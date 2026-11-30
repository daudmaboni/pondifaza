// Show the page's shape while it loads, never a blank screen (Glide rule 12).
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-3 px-3 pt-3.5" aria-busy="true" aria-label="Inapakia">
      <div className="h-[120px] bg-pitch -mx-3 -mt-3.5 mb-1" />
      <div className="skeleton h-[118px]" />
      <div className="skeleton h-[360px]" />
      <div className="skeleton h-[250px]" />
    </div>
  );
}
