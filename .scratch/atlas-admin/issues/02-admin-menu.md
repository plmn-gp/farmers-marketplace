# Build protected menu and catalogue

Status: claimed
Type: task
Blocked by: 01

## Scope and acceptance criteria

Provide Bulgarian navigation at /admin with desktop sidebar and Android drawer. Show existing dataset and source metadata. Enforce editor/publisher permissions on the server, including direct route and action access. Public readers continue without login. Verify keyboard focus and Android navigation.

See [the specification](../spec.md).

## Comments

Implemented protected /admin dashboard, Bulgarian sidebar/mobile drawer, dataset/source/theme catalogues, search, login/logout, role-based navigation and direct-route checks. Future sections explicitly report their planned stage.

Production browser checks passed with an isolated mocked identity provider, including signed-out redirects, invalid login/retry, owner-only access denied to an editor, inactive membership, mobile navigation without overflow, catalogue filtering, logout and public atlas access. Desktop/mobile screenshots are in ../evidence/. No production authentication bypass exists.

Implementation and local checks are complete. Keep claimed pending ticket 01 and a real-project authentication/RLS smoke test. No live project has been configured or deployed.
