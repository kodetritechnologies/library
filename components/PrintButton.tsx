"use client";

export default function PrintButton({
  label = "Print / Save PDF",
  fileName,
}: {
  label?: string;
  fileName?: string;
}) {
  const handlePrint = () => {
    if (!fileName) {
      window.print();
      return;
    }
    const prevTitle = document.title;
    document.title = fileName;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <button
      type="button"
      className="btn sm"
      onClick={handlePrint}
    >
      {label}
    </button>
  );
}
