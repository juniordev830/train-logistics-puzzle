import unittest
from core import Puzzle


class RailTests(unittest.TestCase):
    def build(self):
        p = Puzzle(4, 2)
        for x in range(3):
            p.put((x, 0), "EW")
        return p

    def test_valid_route_arrives(self):
        p = self.build()
        result = p.run()
        self.assertEqual(result.status, "arrived")
        self.assertEqual(result.visited, ((0, 0), (1, 0), (2, 0)))

    def test_gap_stops_without_success(self):
        p = Puzzle(4, 2)
        p.put((0, 0), "EW")
        p.put((2, 0), "EW")
        self.assertEqual(p.run().reason, "missing rail")

    def test_incompatible_track_rejected_by_simulation(self):
        p = Puzzle(4, 2)
        p.put((0, 0), "EW")
        p.put((1, 0), "NS")
        self.assertEqual(p.run().reason, "incompatible connector")

    def test_remove_and_replace_rail_without_resetting_board(self):
        p = self.build()
        self.assertTrue(p.remove((1, 0)))
        self.assertEqual(p.run().reason, "missing rail")
        self.assertEqual(set(p.rails), {(0, 0), (2, 0)})
        self.assertFalse(p.remove((1, 0)))
        self.assertEqual(set(p.rails), {(0, 0), (2, 0)})
        p.put((1, 0), "WE")
        self.assertEqual(p.run().status, "arrived")

    def test_remove_rejects_invalid_coordinates_without_mutation(self):
        p = self.build()
        before = dict(p.rails)
        for cell in ((4, 0), (-1, 0), (0.0, 0), [0, 0]):
            with self.subTest(cell=cell):
                with self.assertRaises(ValueError):
                    p.remove(cell)
                self.assertEqual(p.rails, before)

    def test_reset_clears_all_rails(self):
        p = self.build()
        p.reset()
        self.assertEqual(p.rails, {})
        self.assertEqual(p.run().status, "blocked")

    def test_invalid_cells_and_rail_overwrite(self):
        p = self.build()
        with self.assertRaises(ValueError):
            p.put((0, 0), "NS")
        with self.assertRaises(ValueError):
            p.put((99, 0), "EW")
        with self.assertRaises(ValueError):
            p.put((0, 1), "ENW")


if __name__ == "__main__":
    unittest.main()
