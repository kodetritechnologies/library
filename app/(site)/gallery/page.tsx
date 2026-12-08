"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  Armchair,
  BookOpen,
  Images,
  Landmark,
  Maximize2,
} from "lucide-react";

import "./gallery.css";

const galleryItems = [
  {
    id: 1,
    title: "Study Hall",
    category: "Study Space",
    image: "/images/gallery/study-hall.jpg",
    icon: Users,
  },
  {
    id: 2,
    title: "Lounge Area",
    category: "Seating",
    image: "/images/gallery/lounge-area.jpg",
    icon: Armchair,
  },
  {
    id: 3,
    title: "Reading Room",
    category: "Reading",
    image: "/images/gallery/reading-room.jpg",
    icon: BookOpen,
  },
  {
    id: 4,
    title: "Study Area",
    category: "Study Space",
    image: "/images/gallery/study-area.jpg",
    icon: Armchair,
  },
  {
    id: 5,
    title: "Library Entrance",
    category: "Library",
    image: "/images/gallery/library-entrance.jpg",
    icon: Landmark,
  },
  {
    id: 6,
    title: "Book Collection",
    category: "Reading",
    image: "/images/gallery/book-collection.jpg",
    icon: BookOpen,
  },
];

const categories = [
  "All",
  "Study Space",
  "Seating",
  "Reading",
  "Library",
];

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedImage, setSelectedImage] = useState<number | null>(null);

  const filteredImages = galleryItems.filter((item) => {
    return (
      activeCategory === "All" ||
      item.category === activeCategory
    );
  });

  const selectedIndex = filteredImages.findIndex(
    (item) => item.id === selectedImage
  );

  const currentImage =
    selectedIndex >= 0 ? filteredImages[selectedIndex] : null;

  const closeLightbox = () => setSelectedImage(null);

  const showNext = () => {
    if (selectedIndex === -1) return;

    const nextIndex = (selectedIndex + 1) % filteredImages.length;
    setSelectedImage(filteredImages[nextIndex].id);
  };

  const showPrevious = () => {
    if (selectedIndex === -1) return;

    const previousIndex =
      (selectedIndex - 1 + filteredImages.length) %
      filteredImages.length;

    setSelectedImage(filteredImages[previousIndex].id);
  };

  return (
    <main className="gallery-page">


      <section className="gallery-hero">

        <div className="gallery-hero-content">
          <span className="gallery-eyebrow">
            OUR GALLERY
          </span>

          <h1>
            Explore Our
            <span> Space</span>
          </h1>

          <div className="gallery-underline" />

          <p>
            Take a look at our modern library space,
            comfortable seating and peaceful environment
            where dreams come true.
          </p>

          <Link
            href="/facilities"
            className="gallery-primary-btn"
          >
            View Our Facilities
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="gallery-hero-image">
          <Image
            src="/images/hero-studyhall-clean.jpg"
            alt="Vikramaditya Library Study Hall"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />
        </div>

      </section>


      <section className="gallery-main-section">

        <div className="gallery-section-heading">
          <span>A GLIMPSE OF OUR LIBRARY</span>

          <h2>Gallery</h2>

          <div className="gallery-underline center" />

          <p>
            Moments that inspire, spaces that empower.
          </p>
        </div>


        <div className="gallery-filters">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={
                activeCategory === category
                  ? "gallery-filter active"
                  : "gallery-filter"
              }
              onClick={() => {
                setActiveCategory(category);
                setSelectedImage(null);
              }}
            >
              {category}
            </button>
          ))}
        </div>


        <div className="gallery-grid">

          {filteredImages.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                className="gallery-card"
                key={item.id}
                onClick={() => setSelectedImage(item.id)}
                aria-label={`View ${item.title}`}
              >

                <div className="gallery-card-image">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(max-width: 600px) 100vw, (max-width: 950px) 50vw, 33vw"
                  />

                  <div className="gallery-image-overlay">
                    <Maximize2 size={25} />
                  </div>
                </div>

                <div className="gallery-card-footer">
                  <Icon size={22} />
                  <span>{item.title}</span>
                </div>

              </button>
            );
          })}

        </div>

        {filteredImages.length === 0 && (
          <p className="gallery-empty">
            No images available in this category.
          </p>
        )}

      </section>


      {currentImage && (
        <div
          className="gallery-lightbox"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >

          <button
            type="button"
            className="gallery-lightbox-close"
            onClick={closeLightbox}
            aria-label="Close image preview"
          >
            <X size={27} />
          </button>

          <button
            type="button"
            className="gallery-lightbox-arrow previous"
            onClick={(event) => {
              event.stopPropagation();
              showPrevious();
            }}
            aria-label="Previous image"
          >
            <ChevronLeft size={32} />
          </button>

          <div
            className="gallery-lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="gallery-lightbox-image">
              <Image
                src={currentImage.image}
                alt={currentImage.title}
                fill
                sizes="90vw"
              />
            </div>

            <div className="gallery-lightbox-caption">
              <h3>{currentImage.title}</h3>

              <span>
                {selectedIndex + 1} / {filteredImages.length}
              </span>
            </div>

          </div>

          <button
            type="button"
            className="gallery-lightbox-arrow next"
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            aria-label="Next image"
          >
            <ChevronRight size={32} />
          </button>

        </div>
      )}


      <section className="gallery-cta">

        <div className="gallery-cta-icon">
          <Images size={48} />
        </div>

        <div className="gallery-cta-content">
          <h2>Be a Part of Our Library</h2>

          <p>
            Experience a peaceful and productive study environment.
          </p>
        </div>

        <Link href="/contact" className="gallery-cta-btn">
          Contact Us
          <ArrowRight size={17} />
        </Link>

      </section>

    </main>
  );
}