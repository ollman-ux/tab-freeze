TabFreeze 2.1.0
================

Install
1. Extract this ZIP.
2. Open chrome://extensions in Chrome.
3. Enable Developer mode.
4. Choose "Load unpacked".
5. Select the TabFreeze_2.1 folder (the folder containing manifest.json).

Features
- Automatically discards eligible inactive HTTP/HTTPS tabs.
- Custom inactivity delay (1 minute–24 hours; enter any whole number).
- Pause/resume, manual scan, allowlisted domains.
- Tab list and Wake buttons for discarded tabs.
- Seven-day history of successful discards.
- Midnight Blue default, plus Arctic, Dark and Light themes.
- Device-wide memory/CPU readings where Chrome exposes the system APIs.

Accuracy notes
- Chrome's tab discard API does not provide RAM saved per tab. TabFreeze counts successful discards instead.
- CPU and memory readings are device-wide, not per-tab.
- System monitor readings may be unavailable on some Chrome builds/platforms.
- Chrome may throttle extension alarms; scans are periodic, not exact-to-the-second.
- TabFreeze never attempts to discard the active, pinned, audible, incognito, loading,
  non-HTTP(S), explicitly non-discardable, allowlisted, or in-progress-download tabs.

Permissions
tabs: inspect tabs and discard eligible tabs
storage: save settings and local history
alarms: schedule periodic scans
downloads: protect tabs associated with active downloads
system.memory/system.cpu: optional device-wide system metrics
