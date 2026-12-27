#!/usr/bin/env python3
"""Порядок завдань у темах ЗНО. Перемішує завдання кожної теми сталим псевдовипадковим порядком (seed — id теми).

Результати учнів зберігаються за id завдання, тож від порядку не залежать. Журнал «Спроби», повідомлення про помилки
й жива панель пишуть НОМЕР завдання, тому кожне завдання має сталий номер «o» (номер у початковому порядку):
саме він іде в журнал, а адмін-панель переводить його в нинішній номер за масивом «o» в zno/index.json.
Повторний запуск нічого не змінює. Запуск: python3 tools/zno_order.py
"""
import hashlib, json, pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "zno"


def shuffled(tid, tasks):
    """Повертає завдання в новому порядку; «o» — номер у початковому порядку (з 1)."""
    if not all("o" in t for t in tasks):
        tasks = [dict(t, o=i) for i, t in enumerate(tasks, 1)]
    return sorted(tasks, key=lambda t: hashlib.md5(("%s|%s" % (tid, t["id"])).encode()).hexdigest())


def main():
    p = OUT / "index.json"
    index = json.loads(p.read_text(encoding="utf-8"))
    for t in index["topics"]:
        f = OUT / "t" / (t["id"] + ".json")
        d = json.loads(f.read_text(encoding="utf-8"))
        d["tasks"] = shuffled(t["id"], d["tasks"])
        t["ids"] = [x["id"] for x in d["tasks"]]
        t["o"] = [x["o"] for x in d["tasks"]]
        f.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    p.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
