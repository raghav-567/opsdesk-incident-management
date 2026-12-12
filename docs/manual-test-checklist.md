# OpsDesk manual frontend test checklist

Use this list for a by-hand pass over the UI before a demo or release. The automated suites
(`npm test`, `npm run e2e`) cover the same flows; this list adds what a person judges best:
layout, wording, focus and feel.

## Setup

1. `docker compose up -d`, `cp .env.example .env`, `npm install`, `npm run seed`, `npm run dev`.
2. Open <http://localhost:5173> in Chrome. Keep DevTools open on **Console** (it should stay free
   of errors) and **Network** (filter `api/v1`).
3. In the top bar, check that **Acting as** shows a team member (the first one is picked on a
   fresh browser).

Tick each box when it behaves as described. Note the browser, viewport and any deviation.

## 1. Create an incident

- [ ] Sidebar → **Report incident** opens the form; the page title reads "Report incident · OpsDesk".
- [ ] Clicking **Report incident** with an empty form shows field errors under Title and Severity, and **no** POST appears in Network.
- [ ] Fill Title, Severity = High, a Description, Service `payments-gateway`, Tags `payments, P1`; submit.
- [ ] POST `/incidents` returns **201**; you land on `/incidents/INC-xxxx`; a toast says "INC-xxxx reported".
- [ ] The header shows the key, the High badge, the Open badge, "Unassigned", "Reported by" the Acting-as member, the service, and the tags `#payments #p1` (lower-cased).
- [ ] The timeline's first entry is "<you> reported this incident".
- [ ] Too-long values: a title over 120 characters shows an inline error and nothing is sent.

## 2. View and filter incidents

- [ ] **Incidents** lists 20 rows with a "40 incidents · page 1 of 2" footer; **Next** loads page 2 and the URL gets `?page=2`.
- [ ] Typing in **Search** narrows the list after a short pause (one request, not one per keystroke); `q=` appears in the URL. Searching `INC-0003` finds that incident; `a.b` or `(` does not error.
- [ ] Status chips (Open, Investigating, Resolved) and severity chips toggle on/off (highlighted when on) and combine. Clicking two chips quickly keeps **both**.
- [ ] **Assignee** filters by a person or "Unassigned".
- [ ] **Sort by** Severity with **Order** "Most severe first" puts Critical at the top; Status sorts Open → Investigating → Resolved; Title is A→Z, case-insensitive.
- [ ] Reload the page: the search text, chips, assignee and sort are all still applied.
- [ ] Copy the URL into a new tab: the same view opens.
- [ ] A filter combination with no results shows "No incidents match these filters" with a **Clear filters** button that resets everything.
- [ ] The back button steps back through filter changes sensibly.

## 3. Update severity and status

- [ ] On an incident, **Triage → Severity** to Critical: the badge changes immediately, a "Severity updated" toast appears, PATCH returns 200, and the timeline adds "changed severity from High to Critical".
- [ ] **Status** to Investigating: same pattern; the timeline says "changed status from Open to Investigating".
- [ ] Reload: both values persist.
- [ ] **Rollback:** stop the API (Ctrl+C the dev server's API, or see §8), change Status: the change reverts and an error toast explains why.
- [ ] **Edit** opens a modal with the current values; changing only the title sends a PATCH containing only `title`; Escape or Cancel closes it without saving.

## 4. Assign an incident

- [ ] **Triage → Assignee** to a member: the header and the Assignee select show the name, and the timeline says "assigned to <name>".
- [ ] Reassigning says "reassigned from A to B"; choosing **Unassigned** says "unassigned <name>".
- [ ] The incident appears under that person's **Workload** on the dashboard, and the list filter for that assignee includes it.

## 5. Add comments

- [ ] **Comment** is disabled while the box is empty or only spaces.
- [ ] Post a multi-line comment: it appears at the bottom with your name and time, line breaks kept; the box clears; the count next to "Comments" increases; the timeline adds "commented".
- [ ] The character counter reaches 2000 and stops accepting input.
- [ ] Switch **Acting as** to another member and comment: the new comment shows the new author.
- [ ] HTML such as `<b>hi</b>` is shown as text, not rendered.

## 6. Resolve an incident

- [ ] Set Status to **Resolved**: the Resolved badge shows, the header gains a "Resolved <date>" entry, and the live pulse dot next to the key stops.
- [ ] The dashboard's "Mean time to resolve" card shows one more resolved incident, and the Unresolved count drops by one.
- [ ] Reopen (Status → Open): the "Resolved" date disappears; the timeline records the change.

## 7. Delete an incident

- [ ] **Delete** opens a confirmation naming the key; **Cancel** leaves everything as it was.
- [ ] Confirm: DELETE returns **204**; you go back to the list with a "INC-xxxx deleted" toast.
- [ ] The incident is gone from search, the list and the dashboard totals.
- [ ] Visiting its URL directly shows "Not found: Incident INC-xxxx does not exist or was deleted."
- [ ] An unknown URL such as `/nope` or `/incidents/INC-99999` shows the Not found page with a way back.

## 8. Loading, empty and error states

- [ ] Throttle Network to "Slow 3G": each page shows a spinner with a label ("Loading incidents…"), never a blank area.
- [ ] **Database down:** `docker compose stop mongo`, then reload Incidents. Within about a second the page shows **"Database unavailable … Retrying automatically…"**; `GET /api/v1/health` returns 503 with `db: "disconnected"`. Submitting a new incident shows "The database is unavailable" on the form. `docker compose start mongo`, wait a few seconds, click **Try again** (or wait): the list returns.
- [ ] **API down:** stop the dev server's API process: pages show "Cannot reach the OpsDesk server".
- [ ] **Empty database:** with no incidents (for example a fresh DB without seeding), the dashboard and the list show "No incidents yet" with a **Report incident** button.
- [ ] Toasts disappear by themselves after about 4 s and can be dismissed with ×.

## 9. Layout and responsiveness

- [ ] Desktop (≥ 1280 px): the sidebar shows icons and labels; **Collapse** shrinks it to an icon rail (hovering shows each label); reload keeps it collapsed; **Expand** restores it.
- [ ] Tablet (768–1024 px): the filter grid wraps cleanly; the detail page stacks the Triage and Activity panels below the content.
- [ ] Phone (390 px, DevTools device mode): the sidebar is hidden; the ☰ button opens a drawer with the nav and the Acting-as selector; tapping a link, the backdrop or Escape closes it.
- [ ] On a phone, the incident list shows **cards** (key, title, badges, assignee, time) rather than a table, and no page scrolls sideways.
- [ ] Long titles and descriptions wrap rather than overflow.

## 10. Keyboard and accessibility

- [ ] Pressing Tab on a fresh page first reveals **Skip to content**; Enter moves focus to the main area.
- [ ] Every control is reachable by Tab, with a visible cyan focus ring.
- [ ] Filter chips announce their pressed state (`aria-pressed`); form errors are announced and linked to their fields.
- [ ] Modals trap the eye: focus moves into them on open, Escape closes them, and focus returns to the button that opened them.
- [ ] Text stays readable (contrast) on the dark background, including badge text and hints.
- [ ] Each page sets a meaningful browser-tab title.

## 11. Team management

- [ ] Sidebar → **Team** lists every member with their email and a role selector; the Acting-as member is marked **You**.
- [ ] **Add member** with an empty form shows field errors and sends nothing; a valid name, email (mixed case) and role adds the member, lower-cases the email, clears the form and shows a toast; the member appears in the Acting-as selector and assignee pickers.
- [ ] Adding the same email again (any case) shows "A team member with this email already exists" under Email.
- [ ] Changing a role shows a toast and survives a reload.
- [ ] **Deactivate** greys the row and shows **Deactivated** with a **Reactivate** button; the member disappears from Acting-as and the assignee pickers, while incidents already assigned to them show "Name (deactivated)" in the Triage panel.
- [ ] Deactivating the only active member is refused with an error toast.
- [ ] Empty database (set `MONGODB_URI` to `mongodb://localhost:27017/opsdesk-empty` and restart `npm run dev`; indexes are built at boot, so do not drop the live database instead): the top bar shows **Add a team member to get started**; adding a member there makes them the Acting-as user, and reporting an incident works.
