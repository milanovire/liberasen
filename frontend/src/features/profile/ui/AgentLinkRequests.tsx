import { useCallback, useEffect, useState } from "react";
import { userApiClient } from "../../../entities/user/api/userApi";
import type { AgentLinkRequest } from "../../../entities/user/model/types";
import { errorMessage } from "../../../shared/lib/error";
import { formatDate } from "../../../shared/lib/format";
import { Button } from "../../../shared/ui/Button";
import { Spinner } from "../../../shared/ui/Spinner";

export const AgentLinkRequests = () => {
  const [requests, setRequests] = useState<AgentLinkRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setRequests(await userApiClient.getPendingAgentLinks());
      setError(null);
    } catch {
      setRequests([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const respond = async (linkId: number, accept: boolean) => {
    setBusyId(linkId);
    setError(null);
    try {
      if (accept) {
        await userApiClient.confirmAgentLink(linkId);
      } else {
        await userApiClient.declineAgentLink(linkId);
      }
      setRequests((prev) => prev?.filter((r) => r.id !== linkId) ?? prev);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (requests === null) return <Spinner label="Checking agent requests…" />;
  if (requests.length === 0) return null;

  return (
    <section className="profile-agent-links">
      <h2>Travel agent requests</h2>
      <p className="profile-muted">
        A travel agent wants to manage bookings on your behalf. Confirm to establish the
        relationship, or decline to keep your account private.
      </p>
      {error && <p className="profile-error">{error}</p>}
      {requests.map((r) => (
        <div key={r.id} className="profile-agent-link">
          <div>
            <strong>
              {r.agentFirstName} {r.agentLastName}
            </strong>
            <div className="profile-muted">
              {r.agentEmail} · requested {formatDate(r.createdAt)}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              size="sm"
              loading={busyId === r.id}
              onClick={() => void respond(r.id, true)}
            >
              Confirm
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busyId === r.id}
              onClick={() => void respond(r.id, false)}
            >
              Decline
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
};
