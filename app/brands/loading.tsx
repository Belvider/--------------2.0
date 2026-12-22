export default function LoadingCatalog() {
  return (
    <div className="portal-workspace space-y-5 pt-5" aria-label="Завантаження матеріалів" aria-busy="true">
      <div className="skeleton h-12 rounded-full" />
      <div className="skeleton h-80 rounded-3xl" />
      <div className="collection-grid">
        {[0, 1, 2].map(id => <div className="skeleton h-56 rounded-3xl" key={id} />)}
      </div>
    </div>
  );
}
