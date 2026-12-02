import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Header from "../components/Header";
import CatalogueCard from "../components/CatalogueCard";

import {
  getCatalogue,
  updateJewellery,
  deleteJewellery,
  generateMissingEmbeddings,
} from "../services/api";

import "../styles/catalogue.css";
import "../styles/generate-embedding-button.css";
import "../styles/catalogue-pagination.css";

/* =========================================================
   JEWELLERY TYPES
========================================================= */

const JEWELLERY_TYPES = [
  "LP",
  "GP",
  "LAD",
  "GAD",
  "SSL",
  "SSG",
  "WB",
  "EMROLD",
  "KACHUWA TORTOISE",
  "CHALA MIX",
  "OMP",
  "GF",
  "FOTO",
  "LBR",
  "GBR",
  "PENDELS",
  "HIGHPOLISHCHARMS",
  "CUTTING CHARMS",
  "LCH",
  "SIMBA",
  "LETTERS",
  "OMRING",
  "RAJMUDRA",
  "OTHERS EXTRA",
  "GCH",
];

/* =========================================================
   HELPER FUNCTIONS
========================================================= */

function getItemId(item) {
  return item?.design_id || item?.id || item?._id || "";
}

function getItemName(item) {
  return item?.name || item?.design_name || "";
}

function getItemCollection(item) {
  return item?.collection || "";
}

function getItemType(item) {
  return item?.type || "";
}

function getItemDescription(item) {
  return item?.description || "";
}

function getItemImage(item) {
  return item?.image_url || item?.image || item?.image_path || "";
}

function getEmbeddingProgress(data, fallbackTotal) {
  const payload = data?.data && typeof data.data === "object" ? data.data : data;
  const current = Number(
    payload?.current ?? payload?.processed ?? payload?.embedded_count ??
    payload?.completed_count ?? payload?.index,
  );
  const total = Number(payload?.total ?? payload?.total_count ?? payload?.count);
  return {
    current: Number.isFinite(current) && current > 0 ? current : null,
    total: Number.isFinite(total) && total > 0 ? total : fallbackTotal,
    message: payload?.message || "",
  };
}

/* =========================================================
   PAGE
========================================================= */

function ManageJewelleryPage() {
  const [items, setItems] = useState([]);

  const [statistics, setStatistics] = useState({
    total: 0,
    gold: 0,
    prototype: 0,
  });

  const [search, setSearch] = useState("");

  const [collection, setCollection] = useState("all");

  // Client-side pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [embeddingJob, setEmbeddingJob] = useState({ status: "idle", current: null, total: 0, message: "" });

  async function handleGenerateEmbeddings() {
    setError("");
    setSuccess("");
    setEmbeddingJob({ status: "running", current: null, total: statistics.total, message: "" });
    try {
      const result = await generateMissingEmbeddings((data) => {
        const progress = getEmbeddingProgress(data, statistics.total);
        setEmbeddingJob((job) => ({ ...job, ...progress, status: "running" }));
      });
      const progress = getEmbeddingProgress(result, statistics.total);
      setEmbeddingJob({ ...progress, status: "complete" });
      setSuccess(
        progress.current != null
          ? `Embedding complete: ${progress.current} of ${progress.total} processed.`
          : `Embedding generation complete. Total designs: ${progress.total}.`,
      );
    } catch (err) {
      setEmbeddingJob((job) => ({ ...job, status: "error" }));
      setError(err.message || "Unable to generate embeddings.");
    }
  }

  /*
   * Selected item for the manage popup.
   */
  const [managingItem, setManagingItem] = useState(null);

  /*
   * Item currently being edited.
   */
  const [editingItem, setEditingItem] = useState(null);

  /*
   * Item waiting for delete confirmation.
   */
  const [deletingItem, setDeletingItem] = useState(null);

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  /* =======================================================
     EDIT FORM
  ======================================================= */

  const [editName, setEditName] = useState("");

  const [editCollection, setEditCollection] = useState("Gold");

  const [editType, setEditType] = useState("");

  const [editDescription, setEditDescription] = useState("");

  const [editImage, setEditImage] = useState(null);

  const [editImagePreview, setEditImagePreview] = useState("");

  /* =======================================================
     LOAD CATALOGUE
  ======================================================= */

  async function loadCatalogue() {
    try {
      setLoading(true);
      setError("");

      const response = await getCatalogue();

      const catalogue =
        response?.items || response?.catalogue || response?.data || [];

      const catalogueItems = Array.isArray(catalogue) ? catalogue : [];

      setItems(catalogueItems);

      setStatistics({
        total: Number(response?.total_count) || catalogueItems.length,

        gold:
          Number(response?.gold_count) ||
          catalogueItems.filter(
            (item) => String(getItemCollection(item)).toLowerCase() === "gold",
          ).length,

        prototype:
          Number(response?.prototype_count) ||
          catalogueItems.filter(
            (item) =>
              String(getItemCollection(item)).toLowerCase() === "prototype",
          ).length,
      });
    } catch (err) {
      console.error("Failed to load jewellery:", err);

      setError(err.message || "Unable to load jewellery.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalogue();
  }, []);

  /* =======================================================
     FILTER
  ======================================================= */

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      const id = String(getItemId(item)).toLowerCase();

      const name = getItemName(item).toLowerCase();

      const type = getItemType(item).toLowerCase();

      const itemCollection = getItemCollection(item).toLowerCase();

      const matchesSearch =
        !query ||
        id.includes(query) ||
        name.includes(query) ||
        type.includes(query) ||
        itemCollection.includes(query);

      const matchesCollection =
        collection === "all" || itemCollection === collection.toLowerCase();

      return matchesSearch && matchesCollection;
    });
  }, [items, search, collection]);

  // Reset pagination whenever the search or collection filter changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, collection]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / itemsPerPage),
  );
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filteredItems.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  // Keep the current page valid after catalogue records are deleted or refreshed.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  /* =======================================================
     OPEN MANAGE POPUP
  ======================================================= */

  function openManage(item) {
    setError("");
    setSuccess("");

    setManagingItem(item);
  }

  /* =======================================================
     CLOSE MANAGE POPUP
  ======================================================= */

  function closeManage() {
    if (saving || deleting) {
      return;
    }

    setManagingItem(null);
  }

  /* =======================================================
     OPEN EDIT
  ======================================================= */

  function openEdit(item) {
    setError("");
    setSuccess("");

    setEditingItem(item);

    setEditName(getItemName(item));

    setEditCollection(getItemCollection(item) || "Gold");

    setEditType(getItemType(item));

    setEditDescription(getItemDescription(item));

    setEditImage(null);

    /*
     * Use the image URL returned by the catalogue API.
     */
    setEditImagePreview(getItemImage(item));

    setManagingItem(null);
  }

  /* =======================================================
     CLOSE EDIT
  ======================================================= */

  function closeEdit() {
    if (saving) {
      return;
    }

    setEditingItem(null);

    setEditImage(null);

    setEditImagePreview("");
  }

  /* =======================================================
     IMAGE CHANGE
  ======================================================= */

  function handleEditImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setEditImage(file);

    const preview = URL.createObjectURL(file);

    setEditImagePreview(preview);
  }

  /* =======================================================
     SAVE EDIT
  ======================================================= */

  async function handleSaveEdit(event) {
    event.preventDefault();

    if (!editingItem) {
      return;
    }

    const id = getItemId(editingItem);

    if (!id) {
      setError("Jewellery ID is missing.");
      return;
    }

    if (!editName.trim()) {
      setError("Please enter the jewellery name.");
      return;
    }

    if (!editCollection) {
      setError("Please select a collection.");
      return;
    }

    if (!editType) {
      setError("Please select a jewellery type.");
      return;
    }

    try {
      setSaving(true);

      setError("");

      await updateJewellery({
        id,
        image: editImage,
        name: editName.trim(),
        collection: editCollection,
        type: editType,
        description: editDescription.trim(),
      });

      setSuccess("Jewellery updated successfully.");

      setEditingItem(null);

      setEditImage(null);

      setEditImagePreview("");

      await loadCatalogue();

      /*
       * Keep success message visible briefly.
       */
      window.setTimeout(() => {
        setSuccess("");
      }, 3500);
    } catch (err) {
      console.error("Failed to update jewellery:", err);

      setError(err.message || "Unable to update jewellery.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     OPEN DELETE CONFIRMATION
  ======================================================= */

  function openDelete(item) {
    setError("");
    setSuccess("");

    setDeletingItem(item);

    setManagingItem(null);
  }

  /* =======================================================
     CLOSE DELETE
  ======================================================= */

  function closeDelete() {
    if (deleting) {
      return;
    }

    setDeletingItem(null);
  }

  /* =======================================================
     CONFIRM DELETE
  ======================================================= */

  async function handleDelete() {
    if (!deletingItem) {
      return;
    }

    const id = getItemId(deletingItem);

    if (!id) {
      setError("Jewellery ID is missing.");
      return;
    }

    try {
      setDeleting(true);

      setError("");

      await deleteJewellery(id);

      setDeletingItem(null);

      setSuccess("Jewellery deleted successfully.");

      await loadCatalogue();

      window.setTimeout(() => {
        setSuccess("");
      }, 3500);
    } catch (err) {
      console.error("Failed to delete jewellery:", err);

      setError(err.message || "Unable to delete jewellery.");
    } finally {
      setDeleting(false);
    }
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="catalogue-page">
      <Header />

      <main className="catalogue-main">
        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <section className="catalogue-hero management-page-hero">
          <div>
            <span className="catalogue-eyebrow">JEWELLERY MANAGEMENT</span>

            <h1>Manage Jewellery</h1>
          </div>

          <div className="management-header-actions">
            <button
              type="button"
              className="management-embedding-button"
              onClick={handleGenerateEmbeddings}
              disabled={embeddingJob.status === "running"}
            >
              <span aria-hidden="true">✧</span>
              {embeddingJob.status === "running"
                ? embeddingJob.current != null
                  ? `Embedding ${embeddingJob.current} of ${embeddingJob.total}`
                  : "Embedding Started"
                : embeddingJob.status === "complete"
                  ? "Embedding Done"
                  : "Generate Embedding"}
            </button>

            <Link to="/add-jewellery" className="management-add-link">
              + Add Jewellery
            </Link>
          </div>
        </section>

        {embeddingJob.status === "running" && (
          <div className="management-alert embedding-progress" role="status" aria-live="polite">
            <span>…</span>
            {embeddingJob.current != null
              ? `Embedding ${embeddingJob.current} of ${embeddingJob.total}`
              : `Embedding started. Total designs: ${embeddingJob.total}. Waiting for progress from the server.`}
            {embeddingJob.message ? ` ${embeddingJob.message}` : ""}
          </div>
        )}

        {/* =================================================
            KPI STATISTICS
        ================================================= */}

        <section className="catalogue-statistics management-statistics">
          <div className="catalogue-stat">
            <span>Total Designs</span>

            <strong>{statistics.total}</strong>
          </div>

          <div className="catalogue-stat">
            <span>Gold</span>

            <strong>{statistics.gold}</strong>
          </div>

          <div className="catalogue-stat">
            <span>Prototype</span>

            <strong>{statistics.prototype}</strong>
          </div>
        </section>

        {/* =================================================
            SUCCESS
        ================================================= */}

        {success && (
          <div className="management-alert success">
            <span>✓</span>

            {success}
          </div>
        )}

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div className="management-alert error">
            <span>!</span>

            {error}
          </div>
        )}

        {/* =================================================
            FILTERS
        ================================================= */}

        <section className="management-toolbar">
          <div className="management-search">
            <span className="management-search-icon">⌕</span>

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by ID, name or type..."
            />

            {search && (
              <button
                type="button"
                className="management-search-clear"
                onClick={() => setSearch("")}
              >
                ×
              </button>
            )}
          </div>

          <div className="management-filter">
            <label htmlFor="collection-filter">Collection</label>

            <select
              id="collection-filter"
              value={collection}
              onChange={(event) => setCollection(event.target.value)}
            >
              <option value="all">All Collections</option>

              <option value="Gold">Gold</option>

              <option value="Prototype">Prototype</option>
            </select>
          </div>
        </section>

        {/* =================================================
            RESULTS SUMMARY
        ================================================= */}

        {!loading && (
          <div className="management-results-summary">
            {(search || collection !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCollection("all");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* =================================================
            LOADING
        ================================================= */}

        {loading && (
          <div className="management-state">
            <div className="management-spinner" />

            <p>Loading jewellery...</p>
          </div>
        )}

        {/* =================================================
            EMPTY
        ================================================= */}

        {!loading && filteredItems.length === 0 && (
          <div className="management-empty">
            <div className="management-empty-icon">◇</div>

            <h2>No jewellery found</h2>

            <p>Try a different search or collection filter.</p>

            {(search || collection !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCollection("all");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

        {/* =================================================
            JEWELLERY GRID
        ================================================= */}

        {!loading && filteredItems.length > 0 && (
          <section className="catalogue-grid management-grid">
            {paginatedItems.map((item) => (
              <CatalogueCard
                key={getItemId(item)}
                item={item}
                managementMode={true}
                onManage={openManage}
              />
            ))}
          </section>
        )}

        {!loading && filteredItems.length > 0 && (
          <div
            className="catalogue-pagination"
            aria-label="Jewellery pagination"
          >
            <div className="catalogue-pagination-info">
              Showing {startIndex + 1}–
              {Math.min(startIndex + itemsPerPage, filteredItems.length)} of{" "}
              {filteredItems.length} designs
            </div>

            <div className="catalogue-pagination-controls">
              <label className="catalogue-page-size">
                <span>Show</span>
                <select
                  value={itemsPerPage}
                  onChange={(event) => {
                    setItemsPerPage(Number(event.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Items per page"
                >
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={48}>48</option>
                </select>
                <span>per page</span>
              </label>

              <button
                type="button"
                className="catalogue-page-button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <div className="catalogue-page-numbers">
                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                ).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className={`catalogue-page-number${currentPage === page ? " active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                    aria-current={currentPage === page ? "page" : undefined}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="catalogue-page-button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ===================================================
          SMALL MANAGE POPUP
      =================================================== */}

      {managingItem && (
        <div
          className="management-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeManage();
            }
          }}
        >
          <div
            className="management-detail-modal"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              className="management-modal-close"
              onClick={closeManage}
              aria-label="Close"
            >
              ×
            </button>

            {/* IMAGE */}

            <div className="management-detail-image">
              {getItemImage(managingItem) ? (
                <img
                  src={getItemImage(managingItem)}
                  alt={getItemName(managingItem)}
                />
              ) : (
                <div className="management-no-image">No image</div>
              )}
            </div>

            {/* INFORMATION */}

            <div className="management-detail-info">
              <span className="management-detail-id">
                {getItemId(managingItem)}
              </span>

              <h2>{getItemName(managingItem)}</h2>

              <div className="management-detail-meta">
                <div>
                  <span>Collection</span>

                  <strong>{getItemCollection(managingItem) || "—"}</strong>
                </div>

                <div>
                  <span>Type</span>

                  <strong>{getItemType(managingItem) || "—"}</strong>
                </div>
              </div>

              {getItemDescription(managingItem) && (
                <p className="management-detail-description">
                  {getItemDescription(managingItem)}
                </p>
              )}

              {/* ACTIONS */}

              <div className="management-detail-actions">
                <button
                  type="button"
                  className="management-edit-button"
                  onClick={() => openEdit(managingItem)}
                >
                  Edit Jewellery
                </button>

                <button
                  type="button"
                  className="management-delete-button"
                  onClick={() => openDelete(managingItem)}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          EDIT POPUP
      =================================================== */}

      {editingItem && (
        <div
          className="management-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeEdit();
            }
          }}
        >
          <form className="management-edit-modal" onSubmit={handleSaveEdit}>
            {/* HEADER */}

            <div className="management-edit-header">
              <div>
                <span>EDIT JEWELLERY</span>

                <h2>{getItemId(editingItem)}</h2>
              </div>

              <button
                type="button"
                className="management-modal-close"
                onClick={closeEdit}
                disabled={saving}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {/* BODY */}

            <div className="management-edit-body">
              {/* IMAGE */}

              <div className="management-edit-image-section">
                <div className="management-edit-image">
                  {editImagePreview ? (
                    <img src={editImagePreview} alt="Jewellery preview" />
                  ) : (
                    <div className="management-no-image">No image</div>
                  )}
                </div>

                <label className="management-image-upload">
                  <span>Replace Image</span>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageChange}
                    disabled={saving}
                  />
                </label>
              </div>

              {/* FIELDS */}

              <div className="management-edit-fields">
                {/* NAME */}

                <div className="management-field">
                  <label htmlFor="edit-name">Jewellery Name</label>

                  <input
                    id="edit-name"
                    type="text"
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    placeholder="Enter jewellery name"
                    disabled={saving}
                  />
                </div>

                {/* COLLECTION */}

                <div className="management-field">
                  <label htmlFor="edit-collection">Collection</label>

                  <select
                    id="edit-collection"
                    value={editCollection}
                    onChange={(event) => setEditCollection(event.target.value)}
                    disabled={saving}
                  >
                    <option value="Gold">Gold</option>

                    <option value="Prototype">Prototype</option>
                  </select>
                </div>

                {/* TYPE */}

                <div className="management-field">
                  <label htmlFor="edit-type">Jewellery Type</label>

                  <select
                    id="edit-type"
                    value={editType}
                    onChange={(event) => setEditType(event.target.value)}
                    disabled={saving}
                  >
                    <option value="">Select jewellery type</option>

                    {JEWELLERY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DESCRIPTION */}

                <div className="management-field management-field-full">
                  <label htmlFor="edit-description">Description</label>

                  <textarea
                    id="edit-description"
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    placeholder="Enter jewellery description"
                    rows={4}
                    disabled={saving}
                  />
                </div>
              </div>
            </div>

            {/* FOOTER */}

            <div className="management-edit-footer">
              <button
                type="button"
                className="management-cancel-button"
                onClick={closeEdit}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="management-save-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================
          DELETE CONFIRMATION
      =================================================== */}

      {deletingItem && (
        <div
          className="management-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              closeDelete();
            }
          }}
        >
          <div className="delete-confirmation-modal">
            <div className="delete-warning-icon">!</div>

            <span className="delete-confirmation-label">DELETE JEWELLERY</span>

            <h2>Are you sure?</h2>

            <p>
              You are about to delete{" "}
              <strong>
                {getItemName(deletingItem) || getItemId(deletingItem)}
              </strong>
              .
              <br />
              This action cannot be undone.
            </p>

            {/* ACTIONS */}

            <div className="delete-confirmation-actions">
              <button
                type="button"
                className="management-cancel-button"
                onClick={closeDelete}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                type="button"
                className="management-delete-confirm-button"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageJewelleryPage;
