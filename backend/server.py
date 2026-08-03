import asyncio
import json
import os
import random
from itertools import count


# 50+ Yaratıcı, Şaşırtıcı ve Eğlenceli Tahmin Soruları
QUESTIONS = [
    ("Ortalama bir su aygırı suyun altında nefesini en fazla kaç dakika tutabilir?", 5),
    ("Bir zürafanın dilinin uzunluğu yaklaşık kaç santimetredir?", 45),
    ("Dünyanın en pahalı pizzası 'Louis XIII' kaç bin dolara satılmaktadır?", 12),
    ("Bir sinekkuşu (hummingbird) saniyede ortalama kaç kez kanat çırpar?", 80),
    ("Titanik filminde 'Rose' karakterini canlandıran Kate Winslet çekimlerde kaç yaşındaydı?", 21),
    ("McDonald's'ın efsanevi Big Mac burgeri ilk kez hangi yılda satılmaya başlandı?", 1967),
    ("Mavi bir balinanın sadece dili yaklaşık kaç kilogram ağırlığındadır?", 2700),
    ("Dünyanın en hızlı insanı Usain Bolt'un saatteki maksimum hızı kaç kilometredir?", 44),
    ("Yetişkin bir insanın tüm damarları uç uca eklense toplam kaç bin kilometre eder?", 100),
    ("Rubik Küpünü en hızlı çözme dünya rekoru kaç saniyedir?", 3),
    ("Dünyada Birleşmiş Milletler tarafından resmi olarak tanınan toplam kaç ülke vardır?", 195),
    ("Bir kedinin her bir kulağında toplam kaç adet kas bulunur?", 32),
    ("Japonya'da hızlı trenlerin (Shinkansen) yıllık ortalama gecikme süresi kaç saniyedir?", 18),
    ("Monopoly oyun tahtasında toplam kaç adet kare bulunur?", 40),
    ("Ortalama bir bulutun ağırlığı yaklaşık kaç ton (bin kg) gelir?", 500),
    ("Bir kanguru tek bir sıçrayışta en fazla kaç metre uzağa atlayabilir?", 9),
    ("Dünyanın en küçük kuşu olan Arı Sinek Kuşu'nun ağırlığı kaç gramdır?", 2),
    ("İnsan çene kası ısırdığında yaklaşık kaç kilogramlık kuvvet uygular?", 90),
    ("Eyfel Kulesi yaz aylarında sıcaklıktan dolayı kaç santimetre uzar?", 15),
    ("Bir arının sadece 1 gram bal yapabilmek için ziyaret ettiği çiçek sayısı kaçtır?", 1500),
    ("Netflix ilk kurulduğunda DVD kiralama şirketiydi. Hangi yılda kurulmuştur?", 1997),
    ("Dünyanın en uzun tırnaklı insanının tırnaklarının toplam uzunluğu kaç metredir?", 9),
    ("Bir karınca kendi ağırlığının en fazla kaç katını kaldırabilir?", 50),
    ("Dünyanın en pahalı tablosu 'Salvator Mundi' kaç milyon dolara satılmıştır?", 450),
    ("Ortalama bir ev sineğinin ömrü yaklaşık kaç gündür?", 28),
    ("Mars'taki Güneş Sisteminin en yüksek dağı Olympus Mons kaç kilometre yüksekliktedir?", 22),
    ("İnsan gözünün teorik çözünürlüğü kaç megapikseldir?", 576),
    ("Tarihteki en uzun süren hapşırma nöbeti toplam kaç gün sürmüştür?", 978),
    ("Bir ahtapotun toplam kaç adet kalbi vardır?", 3),
    ("Dünyanın en büyük Lego yapısı toplam kaç milyon parçadan oluşmaktadır?", 5),
    ("Super Mario oyunu ilk kez hangi yılda piyasaya sürülmüştür?", 1985),
    ("Dünyanın en hızlı kara hayvanı çitanın 0'dan 100 km/s hıza ulaşması kaç saniye sürer?", 3),
    ("Bir golf topunun üzerinde standart olarak kaç adet çukur (dimple) bulunur?", 336),
    ("Harry Potter kitap serisindeki toplam kelime sayısı yaklaşık kaç bindir?", 1084),
    ("Bir salyangoz hiç uyanmadan kesintisiz en fazla kaç yıl uyuyabilir?", 3),
    ("İlk iPhone telefon modeli hangi yılda tanıtılmıştır?", 2007),
    ("Ortalama bir insan ömrü boyunca toplam kaç bin litre su içer?", 75),
    ("Dünyanın en derin gölü olan Baykal Gölü'nün derinliği kaç metredir?", 1642),
    ("Bir koala günde ortalama kaç saat uyur?", 22),
    ("Dünyanın en uzun ömürlü karasal omurgalısı kaplumbağa Jonathan kaç yaşındadır?", 191),
    ("Bir devekuşunun gözü beyninden daha büyüktür. Bir gözü kaç gram ağırlığındadır?", 60),
    ("Dünyanın en pahalı kahvesi Kopi Luwak'ın 1 kilogramı kaç dolardır?", 1000),
    ("Gözlerimizi kırpmadan bir günde ortalama kaç bin kez göz kırparız?", 14),
    ("İlk uzay turisti Dennis Tito uzaya gitmek için kaç milyon dolar ödemiştir?", 20),
    ("Bir zürafanın kalbi dakikada kaç litre kan pompalar?", 60),
    ("İnsan beyninin depolama kapasitesi yaklaşık kaç bin gigabayttır?", 2500),
    ("Güneş'in içine yaklaşık kaç adet Dünya sığabilir (bin adet)?", 1300),
    ("Bir panda günde ortalama kaç kilogram bambu yer?", 12),
    ("Dünyadaki en uzun dizi olan 'Guiding Light' toplam kaç bölüm sürmüştür?", 15762),
    ("Bir bukalamunun dili kendi vücut uzunluğunun kaç katına kadar uzayabilir?", 2),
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
