"""No broker or working-directory state is needed for these tests."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

import bot
import memory


class PersistenceTests(TestCase):
    def setUp(self):
        files = TemporaryDirectory()
        self.addCleanup(files.cleanup)
        self.folder = Path(files.name)
        self.state = self.folder / "daily_state.json"
        self.enterContext(patch.object(bot, "STATE_FILE", self.state))
        self.enterContext(patch.multiple(memory, DATA_DIR=self.folder,
                                         LEDGER=self.folder / "ledger.csv",
                                         LEARNINGS=self.folder / "learnings.md"))

    def test_missing_state_is_distinct_from_invalid_state(self):
        self.assertEqual(bot.load_state(), {"handled_entry": {}, "open": {}, "last_checked": {}})
        for bad in ["{", "null", '{"open":[]}', '{"held":"SPY"}']:
            with self.subTest(bad=bad):
                self.state.write_text(bad)
                with self.assertRaises((RuntimeError, ValueError)):
                    bot.load_state()
                self.assertEqual(self.state.read_text(), bad)

    def test_incomplete_state_write_preserves_previous_file(self):
        good = bot.load_state()
        good["held"] = ["A"]
        bot.save_state(good)
        with self.assertRaises(ValueError):
            bot.save_state({"price": float("nan")})
        self.assertEqual(bot.load_state(), good)
        self.assertEqual(list(self.folder.iterdir()), [self.state])

    def test_failed_ledger_replacement_is_recoverable(self):
        memory.ensure()
        first = memory.row("2025-01-02", "A", "BUY", 10, 1, "first", "paper")
        self.assertEqual(memory.append_rows([first]), 1)
        with patch("memory.os.replace", side_effect=OSError("no space")):
            self.assertEqual(memory.append_rows([first]), 0)
            with self.assertRaises(OSError):
                memory.write_ledger([])
        self.assertEqual(memory.read_ledger(), [first])
        self.assertFalse(list(self.folder.glob("*.tmp")))
        memory.append_rows([], replace_mode="paper")
        self.assertEqual(memory.read_ledger(), [])

    def test_invalid_numbers_rejected_before_start(self):
        text = (bot.BASE_DIR / "config.toml").read_text()
        config = self.folder / "config.toml"
        for old, new in [('interval = "15m"', 'interval = "0m"'),
                         ("stop_atr_multiple = 3.0", "stop_atr_multiple = nan"),
                         ("bb_std = 2.0", "bb_std = inf"),
                         ("core_rebalance_band_pct = 5.0", "core_rebalance_band_pct = inf")]:
            with self.subTest(setting=new):
                self.assertIn(old, text)
                config.write_text(text.replace(old, new))
                with self.assertRaises(ValueError):
                    bot.load_config(config)
