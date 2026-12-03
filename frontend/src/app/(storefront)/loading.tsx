export default function StorefrontLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
      <div className="h-56 rounded-3xl bg-farm-mist border border-farm-border" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-72 rounded-3xl bg-white border border-farm-border" />
        <div className="h-72 rounded-3xl bg-white border border-farm-border" />
        <div className="h-72 rounded-3xl bg-white border border-farm-border" />
      </div>
    </div>
  );
}
