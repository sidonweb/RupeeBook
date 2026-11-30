// The one bordered surface. Use it for a group of related figures or a list,
// not around every single item.
export default function Panel({ as: Component = 'div', className = '', ...props }) {
  return <Component className={`rounded-lg border border-line bg-surface ${className}`} {...props} />;
}
