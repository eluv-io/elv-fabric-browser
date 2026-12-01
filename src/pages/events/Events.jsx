import Events from "@/components/Events";
import ActionsToolbar from "@/components/ActionsToolbar";
import {observer} from "mobx-react";
import {PageHeader} from "@/components/Components";

const EventsPage = observer(() => {
  return (
    <div className="page-container page-container--no-padding">
      <ActionsToolbar/>
      <PageHeader header="Blockchain Events" />
      <Events/>
    </div>
  );
});

export default EventsPage;
