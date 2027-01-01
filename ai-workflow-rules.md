# AI Workflow Rules

## Approach

Use a spec-driven workflow. The six context files define what to build, how to build it, and the current state of progress. Read the relevant context before each implementation unit and work from the approved project requirements.

Act as the senior engineer and technical lead. The designated coding model is the junior implementer and should handle routine code and database changes through focused prompts. Do not implement those changes directly unless the user specifically asks. For each unit, read the relevant context files, prepare a precise implementation prompt with scope, constraints, and acceptance checks, then review the implementer's result against the context files.

Implement the site incrementally. Keep each change focused, reviewable, and easy to verify. Preserve the current product facts, approved business copy, brand direction, and user flows unless the user approves a context-file change first.

## Scoping Rules

- Work on one feature unit at a time, normally by preparing a prompt for the designated coding model.
- Prefer small, verifiable increments over broad speculative changes.
- Keep unrelated UI, payment, data, and admin changes in separate implementation units.
- Make the visual design follow `ui-context.md` and the functional requirements follow `project-overview.md` and `architecture.md`.
- Preserve existing product names, prices, package sizes, contact routes, terms links, and form behavior when the task is visual-only.

## When to Split Work

Split an implementation unit if it combines:

- Public UI changes with payment, database, or webhook work.
- Multiple unrelated routes or workflows.
- Changes across product browsing, consultation, order fulfilment, and staff administration that can be implemented and reviewed separately.
- Behavior that is not clearly defined in the context files.

If a change cannot be reviewed and verified within its defined scope, split it into smaller units.

## Handling Missing Requirements

- Do not invent product behavior or business claims that are not defined in the context files.
- If a requirement is ambiguous, resolve it in the relevant context file before implementing it.
- If a requirement is missing, record it as an open question in `progress-tracker.md` before proceeding with dependent work.
- Distinguish current-site behavior from approved future behavior in documentation and code.
- Treat Paystack as the primary planned payment provider. Do not claim an order is paid until payment is verified server-side.
- Only successfully paid orders can enter the delivery workflow. Delivery statuses are Pending delivery, Out for delivery, Delivered, and Cancelled.
- Customers can create accounts and view only their own previous orders. Admin access is invite-only or created by an existing admin.
- Newsletter subscriptions and marketing campaigns are deferred beyond the initial release.
- Keep the customer post-payment WhatsApp inquiry flow distinct from live order tracking.

## Protected Files

- No code paths have been designated as protected yet.
- Do not overwrite original product images, source assets, or business documents when adding redesign assets. Use new filenames for alternatives unless replacement is explicitly requested.

## Keeping Docs in Sync

Update the relevant context file when implementation changes:

- System architecture, data boundaries, payment handling, or staff access.
- Storage or order-status decisions.
- Code conventions or standards.
- Product, consultation, review, or checkout scope.
- UI tokens, layout patterns, typography, or motion behavior.

Update `progress-tracker.md` after every meaningful implementation change and at the end of a work session when project state has changed.

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope.
2. No invariant in `architecture.md` has been violated.
3. The relevant context files reflect any decisions or changes made.
4. `progress-tracker.md` records the completed work and next unit.
5. The project build passes when a buildable implementation is in place.

