import unittest
from sync_wc27 import HEADER, parse


def feed(*rows):
    return "\n".join([",".join(HEADER), *rows, "END_WC27," + str(len(rows))])


class ScheduleTest(unittest.TestCase):
    plan = "W27-002,2027-01-15,21:00,[ABC],Группа,WC27,План,,"
    played = "W27-001,2026-12-13,21:00,[XYZ],Подготовка,Scrim,Проведён,3,1"

    def test_schedule(self):
        games = parse(feed(self.plan, self.played))
        self.assertEqual(games[0]["score"], [3, 1])
        self.assertEqual(games[1]["start"], "2027-01-15T21:00+03:00")
        self.assertNotIn("score", games[1])
        self.assertEqual(parse(feed()), [])

    def test_zero_and_draw(self):
        self.assertEqual(parse(feed(self.plan.replace("План,,", "Проведён,0,2")))[0]["score"], [0, 2])
        self.assertEqual(parse(feed(self.played[:-3] + "2,2"))[0]["score"], [2, 2])

    def test_reject_broken_export(self):
        for bad in ["", "<html>", feed()[:-1], feed(self.plan, self.plan),
                    feed(self.plan.replace("План,,", "Проведён,1,1")),
                    feed(self.played.replace("21:00", "#REF!")),
                    feed(self.played + ",notes"), feed(self.played.replace("[XYZ]", "<tag>"))]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                parse(bad)
