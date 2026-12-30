# Claudetradingbot project instructions

This workspace contains QuantHangar and its paper trading bot. Its GitHub repository is chan-takeshi/Trading-bot.

After each prompt that changes project files, review and verify the prompt's changes, commit them to the appropriate branch, sync to GitHub, and confirm the remote commit before reporting completion. Use main for ordinary updates unless the user requests a different branch or an existing pull request applies. Use the authenticated GitHub connector when a direct Git push is unavailable. Check the remote version first and preserve unrelated local and remote work.

Include the commit link in the response. If synchronization fails, tell the user which changes remain local. A conversation-only prompt needs no empty commit. Keep credentials, private account records, and unrelated personal files out of this public repository.

Use QuantHangar for the platform, Signal Lab for research and QuantLab for the simulator. The deployed dashboard comes from main under docs/ at https://chan-takeshi.github.io/Trading-bot/. For each confirmed change, run relevant tests before syncing, verify the resulting remote commit and, for site changes, check the Pages deployment for that SHA. Do not treat a local save or an unmerged branch as a published site. Do not submit brokerage orders to test changes.
