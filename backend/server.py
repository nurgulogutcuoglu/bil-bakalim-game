import asyncio
import json
import os
import random
from itertools import count


QUESTIONS = [
    ("Eyfel Kulesi'nin meşale dahil toplam yüksekliği kaç metredir?", 330),
    ("Dünyanın ekvator çevresi yaklaşık kaç kilometredir?", 40075),
    ("Türkiye'nin toplam yüz ölçümü yaklaşık kaç kilometrekaredir?", 783562),
    ("Standart bir maraton koşusu toplam kaç metredir?", 42195),
    ("Ay'ın Dünya'ya ortalama uzaklığı kaç bin kilometredir?", 384),
    ("Titanik yolcu gemisi hangi yılda batmıştır?", 1912),
    ("Özgürlük Heykeli'nin meşale dahil yüksekliği kaç metredir?", 93),
    ("Çin Seddi'nin resmi olarak ölçülen toplam uzunluğu kaç bin kilometredir?", 21),
    ("Pisa Kulesi'nin yapımının tamamlanması kaç yıl sürmüştür?", 199),
    ("Empire State Gökdeleni'nde toplam kaç kat vardır?", 102),
    ("Yetişkin bir insan vücudunda toplam kaç adet kemik bulunur?", 206),
    ("Bir futbol maçındaki standart kalenin genişliği kaç santimetredir?", 732),
    ("Everest Dağı'nın resmi olarak ölçülen yüksekliği kaç metredir?", 8848),
    ("Güneş Sistemindeki en büyük gezegen olan Jüpiter'in toplam kaç uydusu vardır?", 95),
    ("Dünya'nın çekirdek sıcaklığı yaklaşık kaç santigrat derecedir?", 5400),
    ("Satürn gezegeninin en büyük uydusu Titan'ın çapı kaç kilometredir?", 5150),
    ("Dünyanın en uzun nehri Nil Nehri'nin uzunluğu yaklaşık kaç kilometredir?", 6650),
    ("Bir basketbol panya ve çemberinin yerden yüksekliği kaç santimetredir?", 305),
    ("İlk modern Olimpiyat Oyunları hangi yılda düzenlenmiştir?", 1896),
    ("Türkiye Cumhuriyeti hangi yılda kurulmuştur?", 1923),
    ("İstanbul'un fethi hangi yılda gerçekleşmiştir?", 1453),
    ("Mustafa Kemal Atatürk hangi yılda doğmuştur?", 1881),
    ("Bir satranç tahtasında toplam kaç kare bulunur?", 64),
    ("Mariana Çukuru'nun en derin noktası yaklaşık kaç metredir?", 10994),
    ("Bir iskambil destesinde jokerler hariç toplam kaç kart vardır?", 52),
    ("Bir yıl toplam kaç gündür (artık yıl hariç)?", 365),
    ("Güneş ışığının Dünya'ya ulaşması yaklaşık kaç saniye sürer?", 500),
    ("Standart bir piyanoda toplam kaç tuş bulunur?", 88),
    ("İnsan kalbi bir dakikada ortalama kaç kez çarpar?", 72),
    ("Periyodik tablodaki toplam element sayısı kaçtır?", 118),
    ("Hindistan'ın nüfusu yaklaşık kaç milyondur?", 1428),
    ("Süper Lig tarihinde bir sezonda en çok gol atan futbolcu kaç gol atmıştır?", 39),
    ("Erkekler voleybol maçında filenin yüksekliği kaç santimetredir?", 243),
    ("Grönland adasının yüzölçümü kaç bin kilometrekaredir?", 2166),
    ("İlk insanlı Ay yolculuğu Apollo 11 hangi yılda gerçekleşmiştir?", 1969),
    ("Angel Şelalesi'nin toplam yüksekliği kaç metredir?", 979),
    ("Bowling diziliminde toplam kaç lobut bulunur?", 10),
    ("İnsan beyninde yaklaşık kaç milyar nöron bulunur?", 86),
    ("Tenis kortunun çiftler maçındaki genişliği kaç metredir?", 11),
    ("Amerika Birleşik Devletleri'nde toplam kaç eyalet vardır?", 50),
    ("Dünyadaki en soğuk kaydedilen sıcaklık kaç eksi santigrat derecedir?", 89),
    ("Van Gölü'nün yüzölçümü yaklaşık kaç kilometrekaredir?", 3755),
    ("Işık hızı saniyede yaklaşık kaç bin kilometredir?", 300),
    ("Mona Lisa tablosu hangi yılda yapılmaya başlanmıştır?", 1503),
    ("Bir günde toplam kaç dakika vardır?", 1440),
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
        "question": None, "guesses": {}, "timer": None, "used_questions": set(),
        "is_started": False,
    }


def get_random_question(room):
    available = [q for q in QUESTIONS if q[0] not in room["used_questions"]]
    if not available:
        room["used_questions"].clear()
        available = QUESTIONS
    q = random.choice(available)
    room["used_questions"].add(q[0])
    return q


async def advance_to_next_round(room):
    if room["timer"]:
        room["timer"].cancel()
        room["timer"] = None

    if room["round"] >= room["total_rounds"]:
        room["is_started"] = False
        leaderboard = sorted(
            (player_payload(player) for player in room["players"].values()),
            key=lambda player: player["score"], reverse=True,
        )
        await broadcast(room, {"type": "game_finished", "leaderboard": leaderboard})
    else:
        room["round"] += 1
        room["guesses"] = {}
        room["question"] = get_random_question(room)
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

            # Tur 1.si (En iyi tahmin yapan)
            if rank == 0:
                player["streak"] += 1
                if player["streak"] >= 2:
                    # 2 el üst üste 1.lik: Nokta Atış Jokeri verilir, Sis Bombası sıfırlanır
                    player["smoke_bombs_count"] = 0
                    player["exact_correct_count"] = 1
                else:
                    # 1 el 1.lik: Sis Bombası verilir, Nokta Atış sıfırlanır
                    player["smoke_bombs_count"] = 1
                    player["exact_correct_count"] = 0
            else:
                # 1. olamayınca galibiyet serisi sıfırlanır
                player["streak"] = 0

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
                is_create = bool(data.get("is_create", False))
                player_id = next(player_ids)
                used_avatars = {player["avatar_id"] for player in room["players"].values()}
                avatar_id = next((avatar for avatar in range(1, 11) if avatar not in used_avatars), 1)

                has_host = any(player["is_host"] for player in room["players"].values())
                is_host = is_create or not has_host or not room["players"]

                if is_host and has_host and is_create:
                    for player in room["players"].values():
                        player["is_host"] = False

                player = {
                    "id": player_id, "username": username, "avatar_id": avatar_id,
                    "is_host": is_host, "is_ready": False, "score": 0,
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

            elif event_type == "start_game" and client["player_id"] in room["players"]:
                player = room["players"][client["player_id"]]
                if player.get("is_host", False):
                    room["round"] = 1
                    room["guesses"] = {}
                    room["is_started"] = True
                    room["question"] = get_random_question(room)
                    if room["timer"]:
                        room["timer"].cancel()
                    await broadcast(room, {
                        "type": "new_round", "question": room["question"][0],
                        "duration": 15, "round": room["round"], "total_rounds": room["total_rounds"],
                    })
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
                    attacker["smoke_bombs_count"] = 0
                    attacker["exact_correct_count"] = 0
                    attacker["streak"] = 0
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
                    player["exact_correct_count"] = 0
                    player["smoke_bombs_count"] = 0
                    player["streak"] = 0
                    await send_json(send, {"type": "exact_correct_success", "correct_value": room["question"][1]})
                    await broadcast_lobby(room)

            elif event_type == "next_round":
                if room.get("is_started", False):
                    await advance_to_next_round(room)

            elif event_type == "return_to_lobby" and client["player_id"] in room["players"]:
                room["round"] = 1
                room["guesses"] = {}
                room["is_started"] = False
                room["question"] = None
                if room["timer"]:
                    room["timer"].cancel()
                    room["timer"] = None
                for p in room["players"].values():
                    p["score"] = 0
                    p["streak"] = 0
                    p["smoke_bombs_count"] = 0
                    p["exact_correct_count"] = 0
                    p["is_ready"] = False
                await broadcast(room, {
                    "type": "returned_to_lobby",
                    "players": [player_payload(p) for p in room["players"].values()],
                    "total_rounds": room["total_rounds"],
                })
    finally:
        if client in room["clients"]:
            room["clients"].remove(client)
        if client["player_id"] in room["players"]:
            was_host = room["players"][client["player_id"]].get("is_host", False)
            del room["players"][client["player_id"]]
            if was_host and room["players"]:
                next_host_id = next(iter(room["players"]))
                room["players"][next_host_id]["is_host"] = True
            await broadcast_lobby(room)


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(application, host="0.0.0.0", port=port, ws="websockets")
