import {useEffect, useState} from "react";
import UrlJoin from "url-join";
import Path from "path";
import {observer} from "mobx-react";
import JSONField from "@/components/JSONField";
import ActionsToolbar from "@/components/ActionsToolbar";
import {libraryStore, objectStore, routeStore, typeStore} from "@/stores";
import {CopyableField, Linkish, PageHeader, LabelledField, Button} from "@/components/Components";
import {MultiSelect, Tabs} from "@mantine/core";
import {useLocation, useParams} from "wouter";
import AsyncComponent from "@/components/AsyncComponent";
import DataTable from "@/components/DataTable";
import ImageIcon from "@/components/ImageIcon";
import {CreateModuleClassMatcher} from "@/utils/Helpers";

import RefreshIcon from "@/assets/icons/refresh.svg";
import ContentIcon from "@/assets/icons/content.svg";
import VideoIcon from "@/assets/icons/video.svg";
import ContentLibraryGroups from "@/pages/content/ContentLibraryGroups";
import ContentBrowser from "@/components/ContentBrowser";
import {Confirm} from "@/components/Confirm";
import {FormModal} from "@/components/Form";

const S = CreateModuleClassMatcher();

const ContentLibraryTypesForm = observer(({Reload, Close}) => {
  const [typeIds, setTypeIds] = useState(undefined);

  useEffect(() => {
    (async () => {
      await libraryStore.ContentLibrary({
        libraryId: libraryStore.libraryId
      });

      await typeStore.ContentTypes();

      setTypeIds(Object.values(libraryStore.library.types).map(type => type.id));
    })();
  }, []);

  return (
    <FormModal
      loading={!typeIds}
      modalProps={{
        opened: true,
        centered: true
      }}
      legend={`Configure Content Types for ${libraryStore.library?.name || libraryStore.libraryId}`}
      onSubmit={async () => {
        await libraryStore.UpdateContentLibraryTypes({
          libraryId: libraryStore.libraryId,
          typeIds
        });

        Reload();
      }}
      Close={Close}
    >
      <MultiSelect
        label="Content Types"
        value={typeIds}
        onChange={values => setTypeIds(values)}
        data={
          typeStore.allTypes
            .slice()
            .sort((a, b) => (a.name || `zzz${a.hash}`).toLowerCase() < (b.name || `zzz${b.hash}`).toLowerCase() ? -1 : 1)
            .map(type => ({
              label: type.name,
              value: type.id
            }))
        }
      />
    </FormModal>
  );
});


const Actions = observer(({Reload}) => {
  const [, navigate] = useLocation();
  const [showCopyObjectModal, setShowCopyObjectModal] = useState(false);
  const [showContentTypesForm, setShowContentTypesForm] = useState(false);

  return (
    <>
      <ActionsToolbar
        iconActions={[
          {
            icon: RefreshIcon,
            label: "Refresh",
            onClick: Reload
          }
        ]}
        actions={[
          {
            label: "Back",
            path: Path.dirname(routeStore.path),
            variant: "secondary"
          },
          {
            label: "Manage",
            hidden: !(libraryStore.library.isOwner || libraryStore.library.isManager),
            path: UrlJoin(routeStore.path, "edit"),
          },
          {
            label: "Types",
            hidden: !libraryStore.library.isOwner,
            onClick: () => setShowContentTypesForm(true)
          },
          {
            label: libraryStore.library.isContentSpaceLibrary ? "New Content Type" : "Create",
            hidden: !libraryStore.library.canContribute,
            path: UrlJoin(routeStore.path, "create")
          },
          {
            label: "Create From Existing",
            hidden: libraryStore.library.isContentSpaceLibrary || !(libraryStore.library.isManager && libraryStore.library.canContribute),
            onClick: () => setShowCopyObjectModal(true)
          }
        ]}
      />
      {
        !showCopyObjectModal ? null :
          <ContentBrowser
            header="Select Object to Copy"
            Close={() => setShowCopyObjectModal(false)}
            onSelect={async ({versionHash, name}) => {
              await Confirm({
                title: "Create from Existing Object",
                message: `Are you sure you want to copy '${name}' into this library?`,
                onConfirm: async () => {
                  setShowCopyObjectModal(false);

                  const {id} = await objectStore.CopyContentObject({
                    libraryId: libraryStore.libraryId,
                    originalVersionHash: versionHash
                  });

                  navigate(UrlJoin("/content", libraryStore.libraryId, id));
                }
              });
            }}
          />
      }
      {
        !showContentTypesForm ? null :
          <ContentLibraryTypesForm
            Close={() => setShowContentTypesForm(false)}
            Reload={Reload}
          />
      }
    </>
  );
});

const LibraryInfo = observer(() => {
  const library = libraryStore.library;

  const libraryObjectPath = UrlJoin(routeStore.path, library.libraryObjectId);

  const ownerText = library.ownerName ?
    <span>{library.ownerName}<span className="help-text">&nbsp;({library.owner})</span></span> :
    library.owner;

  const types = Object.values(libraryStore.library.types);

  return (
    <div>
      <LabelledField label="Name">
        { library.name }
      </LabelledField>

      <br />

      <LabelledField label="Library ID" copyValue={libraryStore.libraryId}>
        { libraryStore.libraryId }
      </LabelledField>

      <LabelledField label={"Library Object"}>
        <CopyableField value={library.libraryObjectId}>
          <Linkish className="inline-link" to={libraryObjectPath}>
            { library.libraryObjectId }
          </Linkish>
        </CopyableField>
      </LabelledField>

      <LabelledField label={"Contract Address"}>
        <CopyableField value={library.contractAddress}>
          <Linkish className="inline-link" to={UrlJoin(libraryObjectPath, "contract")}>
            { library.contractAddress }
          </Linkish>
        </CopyableField>
      </LabelledField>

      <LabelledField label="KMS ID" copyValue={library.kmsId}>
        { library.kmsId }
      </LabelledField>

      <LabelledField label="Tenant ID" copyValue={library.tenantId}>
        { library.tenantId }
      </LabelledField>

      <LabelledField label="Owner" copyValue={library.owner}>
        { ownerText }
      </LabelledField>

      <LabelledField label="Content Objects" value={libraryStore.library.objectsCount} />

      <br />

      {
        types.length === 0 ? null :
          <>
            <LabelledField label="Content Types" alignTop={true}>
              <div className={S("inline")}>
                {
                  types.map((type, index) =>
                    <>
                      <Linkish
                        key={`library-content-type-${type.id}`}
                        className={S("inline-link")}
                        to={UrlJoin("/content-types", type.id)}
                      >
                        {type.meta.name || type.id}
                      </Linkish>
                      {
                        index >= types.length - 1 ? null :
                          <div>,&nbsp;</div>
                      }
                    </>
                  )
                }
              </div>
            </LabelledField>
            <br />
          </>
      }

      <LabelledField label="Metadata" />

      <JSONField json={library.metadata} />
    </div>
  );
});

const LibraryContent = observer(() => {
  const {libraryId} = useParams();

  const records = libraryStore.library.objects || [];
  return (
    <DataTable
      rightActions={
        <Button to={UrlJoin("/content", libraryId, "create")}>
          New Content Object
        </Button>
      }
      totalRecords={libraryStore.library.objectsCount}
      records={records}
      Load={async (params) => await libraryStore.ListContentObjects({libraryId, params})}
      columns={[
        {
          accessor: "name",
          sortable: true,
          render: record => (
            <Linkish
              to={UrlJoin("/content", libraryId, record.id)}
              className={S("table-item")}
            >
              <div className={S("table-item__icon")}>
                <ImageIcon icon={record.isVideo ? VideoIcon : ContentIcon}/>
              </div>
              <div className={S("table-item__text")}>
                <div className={S("table-item__text-primary")}>
                  {record.name || record.id}
                </div>
                <CopyableField value={record.id} className={S("table-item__text-secondary")}>
                  {record.id}
                </CopyableField>
              </div>
            </Linkish>
          )
        },
        {
          accessor: "duration",
          hidden: !records.find(record => record.isVideo),
          width: 150,
          render: record => (
            <div className={S("table-item")}>
              {
                !record.isVideo ? null :
                  <>
                    <div className={S("table-item__text")}>
                      {
                        record.isLive ?
                          <div className={S("table-item__live-indicator")}>
                            LIVE
                          </div> :
                          <div className={S("table-item__text-secondary")}>
                            {record.duration}
                          </div>
                      }
                    </div>
                  </>
              }
            </div>
          )
        },
        {
          accessor: "lastModified",
          width: 150
        },
      ]}
    />
  );
});

const PageContent = observer(({Reload}) => {
  const {libraryId} = useParams();
  const [tab, setTab] = useState("content");

  if(!libraryStore.library) { return; }

  return (
    <div className="page-container">
      <Actions Reload={Reload} />
      <PageHeader
        header={libraryStore.library.name}
        subHeader={<CopyableField value={libraryId}>{libraryId}</CopyableField>}
      />
      <Tabs my="md" value={tab} onChange={setTab}>
        <Tabs.List>
          <Tabs.Tab value="content">Content</Tabs.Tab>
          <Tabs.Tab value="library">Library Info</Tabs.Tab>
          <Tabs.Tab value="groups">Access Groups</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      {
        tab === "content" ?
          <LibraryContent /> :
          tab === "library" ?
            <LibraryInfo /> :
            <ContentLibraryGroups />
      }
    </div>
  );
});

const ContentLibraryPage = observer(() => {
  const {libraryId} = useParams();
  const [reloadKey, setReloadKey] = useState(Math.random());

  return (
    <AsyncComponent
      key={`page-${reloadKey}-${Math.random()}`}
      Load={async () => await libraryStore.ContentLibrary({libraryId})}
      render={() =>
        <PageContent
          Reload={() => {
            libraryStore.ClearLibraryCache({libraryId});
            setReloadKey(reloadKey + 1);
          }}
        />
      }
    />
  );
});

export default ContentLibraryPage;
