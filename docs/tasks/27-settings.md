# Task 27 — Settings page

**Phase:** 20
**Status:** pending
**Blocked by:** #17, #9, #16
**Blocks:** #32

## Description

Sections: Profiles (list of all profiles with add/edit/delete/duplicate actions — edit form: first/last name, email, phone, links with add/remove, citizenship status dropdown, location city + state fields, languages list with fluency level per entry and add/remove, custom header text field; active profile highlighted; duplicate creates deep copy of all profile data), Export & Versioning (export root path with folder picker, auto-export toggle, name format radio: Last,First / First Last), Templates (default template selection), AI (Claude API key — masked input), Appearance (theme: system/light/dark toggle), Data (Export Database as JSON button, Import from Backup button with file picker). Save button per section or global save.

## Tests

- Profile list CRUD (add/edit/delete)
- Profile duplication UI
- Citizenship dropdown
- Languages add/remove with fluency
- Masked API key input
- Theme toggle persists
- Data export/import buttons
