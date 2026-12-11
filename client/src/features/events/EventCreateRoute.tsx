import { useNavigate } from "react-router-dom";
import { Sheet } from "../../components/ui";
import Events from "./Events";
import Workspace from "./Workspace";

export default function EventCreateRoute() {
  const navigate = useNavigate();
  const close = () => navigate("/app/events");

  return (
    <>
      <Events />
      <Sheet
        close={close}
        title="Create an event"
        description="Start a private draft and refine its page, tickets, and registration later."
      >
        <Workspace mode="new" presentation="sheet" />
      </Sheet>
    </>
  );
}
