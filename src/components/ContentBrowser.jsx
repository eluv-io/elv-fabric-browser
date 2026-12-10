import {observer} from "mobx-react";
import {Modal} from "@mantine/core";
import {useState} from "react";
import DataTable from "@/components/DataTable";
import Fabric from "@/client/Fabric";
import {CopyableField, IconButton, Linkish} from "@/components/Components";
import ImageIcon from "@/components/ImageIcon";
import {CreateModuleClassMatcher} from "@/utils/Helpers";

import LibraryIcon from "@/assets/icons/content.svg";
import BackIcon from "@/assets/icons/directory_back.svg";

const S = CreateModuleClassMatcher();

const ObjectBrowser = observer(({libraryId, onSelect}) => {
  const [content, setContent] = useState({objects: [], count: 0});

  return (
    <DataTable
      records={content.objects}
      paginate
      minHeight={600}
      filterDelay={100}
      totalRecords={content.count}
      Load={async params => {
        const {count, objects} = await Fabric.ListContentObjects({libraryId, params});

        setContent({objects: objects || [], count});
      }}
      columns={[
        {
          accessor: "name",
          sortable: true,
          render: record => (
            <Linkish
              key={record.objectId}
              onClick={() => onSelect({
                libraryId,
                objectId: record.objectId,
                versionHash: record.versionHash,
                name: record.name || record.objectId
              })}
              className={S("table-item")}
            >
              <div className={S("table-item__icon")}><ImageIcon icon={LibraryIcon}/></div>
              <div className={S("table-item__text")}>
                <div className={S("table-item__text-primary")}>
                  {record.name}
                </div>
                <CopyableField value={record.objectId} className={S("table-item__text-secondary")}>
                  {record.objectId}
                </CopyableField>
              </div>
            </Linkish>
          )
        },
        {
          accessor: "duration",
          hidden: !content.objects.find(record => record.isVideo),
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

const LibraryBrowser = observer(({onSelect}) => {
  const [content, setContent] = useState({libraries: [], count: 0});

  return (
    <DataTable
      records={content.libraries}
      paginate
      minHeight={600}
      filterDelay={100}
      totalRecords={content.count}
      Load={async params => {
        const {count, libraries} = await Fabric.ListContentLibraries({params});

        setContent({libraries: Object.values(libraries || {}), count});
      }}
      columns={[
        {
          accessor: "name",
          sortable: true,
          render: record => (
            <Linkish
              key={record.libraryId}
              onClick={() => onSelect({libraryId: record.libraryId, name: record.name})}
              className={S("table-item")}
            >
              <div className={S("table-item__icon")}><ImageIcon icon={LibraryIcon}/></div>
              <div className={S("table-item__text")}>
                <div className={S("table-item__text-primary")}>
                  {record.name}
                </div>
                <CopyableField value={record.libraryId} className={S("table-item__text-secondary")}>
                  {record.libraryId}
                </CopyableField>
              </div>
            </Linkish>
          )
        }
      ]}
    />
  );
});

const ContentBrowser = observer(({header, libraryOnly, onSelect, Close}) => {
  const [selectedLibrary, setSelectedLibrary] = useState(undefined);

  return (
    <Modal
      title={
      <div className={S("inline-text")}>
        {
          !selectedLibrary?.libraryId ? null :
            <IconButton
              size="sm"
              icon={BackIcon}
              title="Back to Library Selection"
              onClick={() => setSelectedLibrary(undefined)}
            />
        }
        <span>
          { header || "Select Content"} {selectedLibrary?.name ? ` - ${selectedLibrary.name}` : ""}
        </span>
      </div>
    }
      size={1000}
      opened
      centered
      onClose={Close}
    >
      {
        selectedLibrary?.libraryId ?
          <ObjectBrowser
            libraryId={selectedLibrary.libraryId}
            onSelect={onSelect}
          /> :
          <LibraryBrowser
            onSelect={
              libraryOnly ?
                onSelect :
                setSelectedLibrary
            }
          />
      }
    </Modal>
  );
});

export default ContentBrowser;
