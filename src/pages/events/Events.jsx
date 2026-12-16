import Events from "@/components/Events";
import ActionsToolbar from "@/components/ActionsToolbar";
import {observer} from "mobx-react";

const EventsPage = observer(() => {
  return (
    <div className="page-container page-container--no-padding">
      <ActionsToolbar header="Blockchain Events" />
      <Events/>
    </div>
  );
});

export default EventsPage;
