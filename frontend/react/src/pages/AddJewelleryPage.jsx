import { useState } from "react";

import Header from "../components/Header";
import ImageUpload from "../components/ImageUpload";
import { addJewellery } from "../services/api";
import "../styles/add-jewellery.css";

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

function AddJewelleryPage() {
  const [selectedImage, setSelectedImage] = useState(null);

  const [name, setName] = useState("");
  const [collection, setCollection] = useState("");
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleSelectedImage(file) {
    setSelectedImage(file || null);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedImage) {
      setError("Please upload a jewellery image.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter the jewellery name.");
      return;
    }

    if (!collection) {
      setError("Please select a collection.");
      return;
    }

    if (!type) {
      setError("Please select a jewellery type.");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await addJewellery({
        image: selectedImage,
        name: name.trim(),
        collection,
        type,
        description: description.trim(),
      });

      if (!response?.success) {
        throw new Error(response?.message || "Unable to add jewellery.");
      }

      setSuccess(
        response?.message || "Jewellery added successfully to the catalogue.",
      );

      setSelectedImage(null);

      // Clear form.
      setName("");
      setCollection("");
      setType("");
      setDescription("");

    } catch (submitError) {
      console.error("Add jewellery error:", submitError);

      setError(submitError.message || "Unable to add jewellery.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="add-page">
      <Header />

      <main className="add-main">
        {/* =====================================================
            HERO
        ====================================================== */}
        <section className="add-hero">
          <div className="add-eyebrow">✦ Catalogue management</div>

          <h1>
            Add new <span>jewellery.</span>
          </h1>

          {/* <p>
            Add a jewellery design to your catalogue and keep its details
            organized for future visual search.
          </p> */}
        </section>

        {/* =====================================================
            MAIN FORM
        ====================================================== */}
        <section className="add-form-card">
          <div className="add-form-grid">
            {/* =================================================
                IMAGE SECTION
            ================================================== */}
            <div className="add-image-column">
              <div className="add-column-heading">
                <span className="add-column-number">01</span>

                <div>
                  <h2>Jewellery image</h2>
                  {/* <p>Upload or capture the design</p> */}
                </div>
              </div>

              <ImageUpload
                image={selectedImage}
                onImageChange={handleSelectedImage}
              />

              <div className="add-image-note">
                <span>✦</span>

                <p>Use a clear image where the jewellery design is visible.</p>
              </div>
            </div>

            {/* =================================================
                DETAILS SECTION
            ================================================== */}
            <div className="add-details-column">
              <div className="add-column-heading">
                <span className="add-column-number">02</span>

                <div>
                  <h2>Jewellery details</h2>
                  {/* <p>Add the catalogue information</p> */}
                </div>
              </div>

              <form className="add-details-form" onSubmit={handleSubmit}>
                {/* NAME */}
                <div className="add-form-group">
                  <label htmlFor="jewellery-name">Jewellery Name</label>

                  <input
                    id="jewellery-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Classic Gold Ring"
                  />
                </div>

                {/* COLLECTION */}
                <div className="add-form-group">
                  <label htmlFor="collection">Collection</label>

                  <select
                    id="collection"
                    value={collection}
                    onChange={(event) => setCollection(event.target.value)}
                  >
                    <option value="">Select collection</option>

                    <option value="Gold">Gold</option>

                    <option value="Prototype">Prototype</option>
                  </select>
                </div>

                {/* TYPE */}
                <div className="add-form-group">
                  <label htmlFor="jewellery-type">Jewellery Type</label>

                  <select
                    id="jewellery-type"
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                  >
                    <option value="">Select jewellery type</option>

                    {JEWELLERY_TYPES.map((jewelleryType) => (
                      <option key={jewelleryType} value={jewelleryType}>
                        {jewelleryType}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DESCRIPTION */}
                <div className="add-form-group">
                  <label htmlFor="description">Description</label>

                  <textarea
                    id="description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Add a short description of the jewellery design"
                    rows={5}
                  />
                </div>

                {/* ERROR */}
                {error && <div className="add-message add-error">{error}</div>}

                {/* SUCCESS */}
                {success && (
                  <div className="add-message add-success">{success}</div>
                )}

                {/* SUBMIT */}
                <button
                  type="submit"
                  className="add-submit-button"
                  disabled={isSubmitting}
                >
                  <span>✦</span>

                  <span>
                    {isSubmitting ? "Adding Jewellery..." : "Add Jewellery"}
                  </span>

                  <strong>→</strong>
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* =====================================================
            PROCESS SECTION
        ====================================================== */}
        <section className="add-process-section">
          <div className="add-process-heading">
            <span>Simple & fast</span>

            <h2>From image to catalogue</h2>
          </div>

          <div className="add-process-grid">
            {/* STEP 01 */}
            <div className="add-process-card">
              <div className="add-process-top">
                <span>↑</span>
                <strong>01</strong>
              </div>

              <h3>Upload</h3>

              <p>Add a clear image of the jewellery design.</p>
            </div>

            {/* STEP 02 */}
            <div className="add-process-card">
              <div className="add-process-top">
                <span>✦</span>
                <strong>02</strong>
              </div>

              <h3>Add details</h3>

              <p>Provide the basic catalogue information for the design.</p>
            </div>

            {/* STEP 03 */}
            <div className="add-process-card">
              <div className="add-process-top">
                <span>✓</span>
                <strong>03</strong>
              </div>

              <h3>Ready for search</h3>

              <p>
                Your jewellery design is saved and ready to be managed from the
                catalogue.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================
          FOOTER
      ====================================================== */}
      <footer className="add-footer">
        <div>
          <strong>JewelMatch AI</strong>
          <span>Visual Jewellery Search</span>
        </div>

        <div>© 2026 JewelMatch AI</div>
      </footer>

    </div>
  );
}

export default AddJewelleryPage;
