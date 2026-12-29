# Building a whole app or flow

The usual failure isn't a poor screen. It's a good-looking app where one task can't be reached, a switch does nothing, or two
rules contradict each other. Work in this order.

**1. List it**
- Every task in the brief, and every kind of person who does it. Every "also", "unless" and "if" in the brief is a line too.
- For each: where it starts, where it ends, and what can stop it. Keep the list. You'll check against it at the end.
- Where a mistake does harm, read [high-stakes.md](high-stakes.md) now.

**2. Rules and data, with no screens**
- Put the rules in plain functions that take the data and give an answer, apart from any view.
- Make a grid: each action down the side, each state the thing can be in across the top. Before, during and after. Mine or
  someone else's. Offline, already sent, changed by someone else. Fill in every cell, even if it's "can't happen".
- Test the grid with a small script and run it. Most clash and offline bugs are an empty cell that fell into a catch-all.
- An ordinary change isn't a clash. Test that the normal case raises no warning.

**3. Every task, plainly**
- Build each one to the end with the platform's own controls. No decoration yet.
- Use the real thing where the platform has it: the real network state, real notifications, the real camera, the real clock.
  Only the server is a stand-in.
- Every person's side is part of the product. With no sign-in yet, let them choose who they are on first launch and in
  settings. Never put a role, a time of day or a screen behind a debug menu.
- Only what fakes a fault goes behind a debug flag, such as "pretend there's no signal".

**4. The design**
- Now the hierarchy, the character and the states. One filled button per screen, for the next thing to do.

**5. Go back to the list**
- Walk each line as that person, in the build that ships. Read what each button changes in the code, not what it says.
- Look for: a setting nothing reads, a message that says "sent" before it is, a step that can be skipped by typing anything,
  a state you can enter and not leave, a notice that's never cleared.
- Fix them, then run the script from step 2 again. Say plainly what's simulated and what you couldn't check.
