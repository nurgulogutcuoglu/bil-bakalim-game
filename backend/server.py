import asyncio
import json
import os
import random
from itertools import count


# 50+ Aşırı İlginç, Şaşırtıcı ve Tahmin Etmesi İnanılmaz Zor Dünya Rekorları ve Gerçekler
QUESTIONS = [
    ("Dünyanın en uzun süre aralıksız çalışan ampulü kaç yıldır hiç sönmeden yanmaktadır?", 123),
    ("Dünyanın en uzun süren hıçkırık tutması krizi (Charles Osborne) toplam kaç yıl sürmüştür?", 68),
    ("Dünyanın en büyük pizzası kaç metrekare büyüklüğünde yapılmıştır?", 1297),
    ("Bir yetişkin insan ömrü boyunca ortalama kaç ton yiyecek tüketir?", 35),
    ("Tarihte en fazla çocuk doğuran kadının (Mrs. Vassilyeva) toplam kaç çocuğu olmuştur?", 69),
    ("Tek seferde kesintisiz en uzun süre uzayda kalan astronot kaç gün uzayda kalmıştır?", 437),
    ("Dünyanın en hızlı kaykay kayma dünya rekoru saatte kaç kilometredir?", 143),
    ("Ortalama bir suaygırının ağzı açıldığında iki çene arası kaç santimetre olur?", 120),
    ("Dünyanın en pahalı dondurması 'Byakuya'nın tek bir porsiyonu kaç bin dolardır?", 6),
    ("Ortalama bir zürafanın kalbinin ağırlığı kaç kilogramdır?", 11),
    ("Tarihte tek bir insanın kazandığı en büyük piyango ikramiyesi kaç milyar dolardır?", 2),
    ("Dünyanın en uzun bacaklı insanının sadece tek bir bacağının uzunluğu kaç santimetredir?", 135),
    ("Bir karıncayiyen bir günde ortalama kaç bin adet karınca ve larva yer?", 30),
    ("Tarihin kayıtlı en uzun insanı Robert Wadlow öldüğünde boyu kaç santimetreydi?", 272),
    ("Tarihteki en büyük elmas olan Cullinan Elması kaç karat ağırlığındadır?", 3106),
    ("Tarihteki en uzun süren tenis maçı (Isner vs Mahut) toplam kaç saat sürmüştür?", 11),
    ("Bir insan hayatının ortalama kaç yılını uykuda geçirir?", 26),
    ("Dünyanın en yüksek binası Burç Halife'nin en üst katı kaçıncı kattır?", 163),
    ("Yeni doğmuş bir panda yavrusunun ağırlığı ortalama kaç gramdır?", 100),
    ("Dünyada ölçülmüş tarihteki en yüksek tsunami dalgası (Lituya Körfezi) kaç metredir?", 524),
    ("Bir tembel hayvanın (sloth) yediği yemeği sindirmesi ortalama kaç gün sürer?", 30),
    ("Tarihteki en uzun süre komada kalan insan (Edwarda O'Bara) kaç yıl komada kalmıştır?", 42),
    ("Bir insanın gözünü hiç kırpmadan durma dünya rekoru kaç dakikadır?", 77),
    ("Dünyanın kayıtlı en ağır insanı Jon Brower Minnoch en fazla kaç kilograma ulaşmıştır?", 635),
    ("Ortalama bir kutup ayısı tek bir öğünde kaç kilogram et yiyebilir?", 45),
    ("Dünyanın en uzun tüneli Gotthard Taban Tüneli toplam kaç kilometredir?", 57),
    ("Bir kraliçe arı bir günde en fazla kaç adet yumurta yumurtlayabilir?", 2000),
    ("Bir insan kalbi bir günde yaklaşık kaç bin kez çarpar?", 100),
    ("Dünyanın en büyük canlı organizması olan Pando kavak korusu kaç bin yaşındadır?", 80),
    ("Bir denizanasının vücudunun yüzde kaçı tamamen sudan oluşur?", 95),
    ("Felix Baumgartner'ın uzay sınırından yaptığı serbest düşüş kaç bin metreden gerçekleşmiştir?", 39),
    ("Dünyanın en hızlı treni Maglev'in deneme sürüşünde ulaştığı rekor hız kaç km/s'dir?", 603),
    ("Dünyanın en yaşlı canlı ağacı Methuselah çam ağacı yaklaşık kaç bin yaşındadır?", 4),
    ("İnsan beynindeki sinir sinyallerinin iletim hızı saatte kaç kilometredir?", 430),
    ("Bir insanoğlunun tek nefeste en derine serbest dalma dünya rekoru kaç metredir?", 214),
    ("Dünyanın en büyük karpuzu kaç kilogram ağırlığında yetiştirilmiştir?", 159),
    ("Bir mavi balinanın sadece kalbi kaç kilogram ağırlığındadır?", 180),
    ("Dünyanın en uzun süren doğum günü partisi kaç saat sürmüştür?", 48),
    ("Bir devekuşunun koşarken ulaştığı maksimum hız saatte kaç kilometredir?", 70),
    ("Dünyanın en çok ziyaret edilen müzesi Louvre'da toplam kaç bin sanat eseri sergilenir?", 38),
    ("Tarihte bir futbol maçında atılan en uzak mesafeli gol kaç metreden atılmıştır?", 96),
    ("Bir bukalamunun dili kendi vücut boyunun kaç katı kadar uzayabilir?", 2),
    ("İnsan vücudunda hayat boyu üretilen toplam ter miktarı kaç bin litredir?", 40),
    ("Dünyanın en hızlı uçan kuşu Bayağı Doğan (Peregrine) dalışta kaç km/s hıza ulaşır?", 389),
    ("Bir deve tek bir seferde kaç litre su içebilir?", 113),
    ("Tarihteki en büyük dinozor Dreadnoughtus yaklaşık kaç ton ağırlığındaydı?", 65),
    ("Dünyanın en uzun süre vizyonda kalan filmi Sholay sinemalarda kaç hafta kalmıştır?", 286),
    ("Bir kutup ayısının kürkünün altındaki deri rengi nedir? (Siyah=1, Beyaz=0)", 1),
    ("Dünyanın en küçük helikopteri kaç kilogram ağırlığındadır?", 75),
    ("Bir insanın hayatı boyunca ürettiği tükürük miktarı kaç bin litredir?", 25),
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
