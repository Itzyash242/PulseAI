# PulseAI API

All calls go to `api.php?r=<route>`. Send the login token in the `X-Auth-Token` header. Errors return `{ "error": "message" }`.

| Method | Route | Body | Success |
| --- | --- | --- | --- |
| POST | `auth/signup` | `name, email, password` | `{ token, user }` |
| POST | `auth/login` | `email, password` | `{ token, user }` |
| GET | `me` | – | `{ user }` |
| PATCH | `me` | `name?, theme?, style?, lang?` (`en`, `gu`, `both`) | `{ user }` |
| POST | `me/password` | `current, next` | `{ ok }` |
| DELETE | `me` | – | `{ ok }` |
| GET / PUT | `chats` | `chats` (max 20) | `{ chats }` / `{ ok }` |
| POST | `chat` | `messages, mode?` | event stream |

Status codes: `400` invalid input, `401` not logged in or wrong credentials, `409` email already registered, `429` rate limited.

## Streaming (`POST chat`)
The response is `text/event-stream`. Each event is `data: {...}` with `{"t":"token"}`, `{"done":1}` or `{"error":"message"}`. `mode: "quiz"` makes the model return quiz JSON for Learn Loop.
