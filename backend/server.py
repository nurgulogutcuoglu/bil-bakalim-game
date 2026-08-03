import asyncio
import json
import os
import random
from itertools import count


QUESTIONS = [
    ("Eyfel Kulesi'nin boyu kaç metredir?", 330),
    ("Dünyanın çevresi yaklaşık kaç kilometredir?", 40075),
    ("Türkiye'nin yüz ölçümü yaklaşık kaç kilometrekaredir?", 783562),
    ("Bir maraton kaç metredir?", 42195),
    ("Ay'ın Dünya'ya ortalama uzaklığı kaç kilometredir?", 384400),
]

rooms = {}
player_ids = count(1)


def player_payload(player):
    return {key: player[key] for key in (
        "id", "username", "avatar_id", "is_host", "is_ready", "score",
        "streak", "smoke_bombs_count", "exact_correct_count",
    )}


async def send_json(send, payload):
    await send({"type": "websocket.send", "text": json.dumps(payload)})


async def broadcast(room, payload):
    for client in list(room["clients"]):
        try:
            await send_json(client["send"], payload)
        except Exception:
            pass


async def broadcast_lobby(room):
    await broadcast(room, {
        "type": "lobby_update",
        "players": [player_payload(player) for player in room["players"].values()],
        "total_rounds": room["total_rounds"],
    })


def new_room():
    return {
        "clients": [], "players": {}, "total_rounds": 5, "round": 1,
        "question": None, "guesses": {}, "timer": None,
    }


async def advance_to_next_round(room):
    if room["timer"]:
        room["timer"].cancel()

    if room["round"] >= room["total_rounds"]:
        leaderboard = sorted(
            (player_payload(player) for player in room["players"].values()),
            key=lambda player: player["score"], reverse=True,
        )
        await broadcast(room, {"type": "game_finished", "leaderboard": leaderboard})
    else:
        room["round"] += 1
        room["guesses"] = {}
        room["question"] = random.choice(QUESTIONS)
        await broadcast(room, {
            "type": "new_round", "question": room["question"][0],
            "duration": 15, "round": room["round"], "total_rounds": room["total_rounds"],
        })
        room["timer"] = asyncio.create_task(round_timer(room))


async def finish_round(room):
    if room["question"] is None:
        return
    answer = room["question"][1]
    guesses = []
    for player_id, value in room["guesses"].items():
        player = room["players"].get(player_id)
        if player:
            guesses.append({
                "player_id": player_id, "username": player["username"],
                "avatar_id": player["avatar_id"], "value": value,
            })

    sorted_guesses = sorted(guesses, key=lambda item: abs(item["value"] - answer))

    for rank, guess in enumerate(sorted_guesses):
        player = room["players"].get(guess["player_id"])
        if player:
            player["score"] += max(10 - rank * 2, 1)

            if rank == 0:
                player["streak"] += 1
                player["smoke_bombs_count"] += 1
            else:
                player["streak"] = 0

            if guess["value"] == answer:
                player["exact_correct_count"] += 1

    await broadcast(room, {
        "type": "timeline_phase", "guesses": guesses,
        "correct_answer": answer,
        "players": [player_payload(player) for player in room["players"].values()],
    })
    room["question"] = None
    if room["timer"]:
        room["timer"].cancel()
    room["timer"] = asyncio.create_task(timeline_timer(room))


async def round_timer(room):
    try:
        await asyncio.sleep(15)
        await finish_round(room)
    except asyncio.CancelledError:
        pass


async def timeline_timer(room):
    try:
        await asyncio.sleep(6)
        await advance_to_next_round(room)
    except asyncio.CancelledError:
        pass


async def application(scope, receive, send):
    if scope["type"] == "http":
        await send({
            "type": "http.response.start",
            "status": 200,
            "headers": [(b"content-type", b"text/plain")],
        })
        await send({"type": "http.response.body", "body": b"WebSocket Server Running"})
        return

    if scope["type"] != "websocket":
        return

    path = scope.get("path", "").strip("/").split("/")
    if len(path) != 3 or path[:2] != ["ws", "game"] or not path[2]:
        await send({"type": "websocket.close", "code": 1008})
        return

    room = rooms.setdefault(path[2].upper(), new_room())
    client = {"send": send, "player_id": None}
    room["clients"].append(client)
    await send({"type": "websocket.accept"})

    try:
        while True:
            event = await receive()
            if event["type"] == "websocket.disconnect":
                break
            if event["type"] != "websocket.receive" or not event.get("text"):
                continue
            try:
                data = json.loads(event["text"])
            except json.JSONDecodeError:
                continue
            event_type = data.get("type")

            if event_type == "ping":
                await send_json(send, {"type": "pong"})

            elif event_type == "join_room":
                username = str(data.get("username", "Oyuncu")).strip()[:50] or "Oyuncu"
                player_id = next(player_ids)
                used_avatars = {player["avatar_id"] for player in room["players"].values()}
                avatar_id = next((avatar for avatar in range(1, 11) if avatar not in used_avatars), 1)
                player = {
                    "id": player_id, "username": username, "avatar_id": avatar_id,
                    "is_host": not room["players"], "is_ready": False, "score": 0,
                    "streak": 0, "smoke_bombs_count": 0, "exact_correct_count": 0,
                }
                room["players"][player_id] = player
                client["player_id"] = player_id
                await send_json(send, {
                    "type": "join_success", "player_id": player_id,
                    "is_host": player["is_host"], "total_rounds": room["total_rounds"],
                })
                await broadcast_lobby(room)

            elif event_type == "select_avatar" and client["player_id"] in room["players"]:
                avatar_id = data.get("avatar_id")
                occupied = any(
                    player["avatar_id"] == avatar_id and player["id"] != client["player_id"]
                    for player in room["players"].values()
                )
                if occupied:
                    await send_json(send, {"type": "avatar_selection_failed", "message": "Avatar zaten kapılmış!"})
                else:
                    room["players"][client["player_id"]]["avatar_id"] = avatar_id
                    await broadcast_lobby(room)

            elif event_type == "player_ready" and client["player_id"] in room["players"]:
                room["players"][client["player_id"]]["is_ready"] = bool(data.get("is_ready", True))
                await broadcast_lobby(room)

            elif event_type == "update_total_rounds":
                room["total_rounds"] = max(1, min(int(data.get("total_rounds", 5)), 10))
                await broadcast_lobby(room)

            elif event_type == "start_game" and room["players"]:
                room["round"] = 1
                room["guesses"] = {}
                room["question"] = random.choice(QUESTIONS)
                await broadcast(room, {
                    "type": "new_round", "question": room["question"][0],
                    "duration": 15, "round": room["round"], "total_rounds": room["total_rounds"],
                })
                if room["timer"]:
                    room["timer"].cancel()
                room["timer"] = asyncio.create_task(round_timer(room))

            elif event_type == "submit_guess" and client["player_id"] in room["players"] and room["question"]:
                room["guesses"][client["player_id"]] = float(data.get("guess"))
                await broadcast(room, {"type": "player_submitted_guess", "player_id": client["player_id"]})
                if len(room["guesses"]) >= len(room["players"]):
                    if room["timer"]:
                        room["timer"].cancel()
                    await finish_round(room)

            elif event_type == "use_sabotage" and client["player_id"] in room["players"]:
                attacker = room["players"][client["player_id"]]
                if attacker["smoke_bombs_count"] > 0:
                    attacker["smoke_bombs_count"] -= 1
                    target_id = data.get("target_id")
                    await broadcast(room, {
                        "type": "sabotage_triggered",
                        "attacker_id": client["player_id"],
                        "target_id": target_id,
                        "effect": "SMOKE_BOMB",
                        "duration": 5,
                    })
                    await broadcast_lobby(room)

            elif event_type == "use_exact_correct_joker" and client["player_id"] in room["players"] and room["question"]:
                player = room["players"][client["player_id"]]
                if player["exact_correct_count"] > 0:
                    player["exact_correct_count"] -= 1
                    await send_json(send, {"type": "exact_correct_success", "correct_value": room["question"][1]})
                    await broadcast_lobby(room)

            elif event_type == "next_round":
                await advance_to_next_round(room)
    finally:
        if client in room["clients"]:
            room["clients"].remove(client)
        if client["player_id"] in room["players"]:
            del room["players"][client["player_id"]]
            await broadcast_lobby(room)


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(application, host="0.0.0.0", port=port, ws="websockets")
