// Server-side ₹ formatting for spoken/text replies. Same output as the client's formatRupees.
const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatRupees(paise) {
  return rupeeFormatter.format(paise / 100);
}
