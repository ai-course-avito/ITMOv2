import unittest
from service import subscribe, subscribers


class SubscribeTest(unittest.TestCase):
    def setUp(self):
        subscribers.clear()

    def test_subscribe(self):
        self.assertEqual(subscribe("Ann"), {"subscribed": True})
        self.assertEqual(subscribers, {"Ann"})

    def test_empty(self):
        for value in ("", " ", "\t\n"):
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "empty name"):
                subscribe(value)
            self.assertEqual(subscribers, set())

    def test_duplicate(self):
        subscribe("Ann")
        subscribe(" Ann ")
        self.assertEqual(subscribers, {"Ann"})

    def test_strip(self):
        subscribe(" Ann ")
        self.assertEqual(subscribers, {"Ann"})

    def test_case_sensitive(self):
        subscribe("Ann")
        subscribe("ann")
        self.assertEqual(subscribers, {"Ann", "ann"})


if __name__ == "__main__":
    unittest.main()
