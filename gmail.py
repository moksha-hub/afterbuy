import base64
from google_auth_oauthlib.flow import InstalledAppFlow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import AuthorizedSession
from vault import root

token = root / "token.json"


def receipts(mid=None):
    s = AuthorizedSession(Credentials.from_authorized_user_file(str(token)))

    def get(path="", **params):
        r = s.get(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages" + path,
            params=params,
            timeout=15,
        )
        r.raise_for_status()
        return r.json()

    if mid:
        msg = get("/" + mid)

        def plain(part):
            if part.get("mimeType") == "text/plain":
                yield base64.urlsafe_b64decode(part["body"].get("data", "")).decode(
                    errors="replace"
                )
            for child in part.get("parts", []):
                yield from plain(child)

        return "\n".join(plain(msg["payload"])) or msg["snippet"]
    out = []
    for x in get(
        q='subject:(receipt OR invoice OR "order confirmation") newer_than:90d',
        maxResults=8,
    ).get("messages", []):
        headers = get("/" + x["id"], format="metadata", metadataHeaders="Subject")[
            "payload"
        ]["headers"]
        out.append(
            dict(
                id=x["id"],
                title=next(
                    (h["value"] for h in headers if h["name"].lower() == "subject"),
                    "Receipt",
                ),
            )
        )
    return out


if __name__ == "__main__":
    flow = InstalledAppFlow.from_client_secrets_file(
        str(root / "client.json"), ["https://www.googleapis.com/auth/gmail.readonly"]
    )
    token.write_text(flow.run_local_server(port=0).to_json())
