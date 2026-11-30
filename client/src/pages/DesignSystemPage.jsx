import { useState } from 'react';
import { ArrowDownLeft, Check, Mic, Package, Phone, Search, Trash2, TriangleAlert, Users } from 'lucide-react';
import Button from '../components/ui/Button';
import IconButton from '../components/ui/IconButton';
import TextField from '../components/ui/TextField';
import SelectField from '../components/ui/SelectField';
import Badge from '../components/ui/Badge';
import Amount from '../components/ui/Amount';
import Panel from '../components/ui/Panel';
import Sheet from '../components/ui/Sheet';
import SegmentedControl from '../components/ui/SegmentedControl';
import EmptyState from '../components/ui/EmptyState';
import { List, ListRow } from '../components/ui/List';
import BrandMark from '../components/BrandMark';
import PageHeader from '../components/PageHeader';

// Dev-only reference for the tokens in styles/index.css and the ui/ components.
// Values here are samples for illustration, not shop data.

const colorGroups = [
  { name: 'Neutrals', tokens: ['page', 'surface', 'sunken', 'line', 'line-strong', 'ink-subtle', 'ink-muted', 'ink'] },
  { name: 'Primary (brand)', tokens: ['brand-50', 'brand-100', 'brand-500', 'brand-600', 'brand-700', 'brand-800'] },
  { name: 'Secondary (voice)', tokens: ['marigold-100', 'marigold-400', 'marigold-500', 'marigold-700'] },
  { name: 'Status', tokens: ['success', 'success-soft', 'danger', 'danger-soft', 'warning', 'warning-soft'] },
];

const typeScale = [
  ['text-display', 'Display · ₹17,150', 'Hero figure, one per screen'],
  ['text-title', 'Title · ग्राहक और सप्लायर', 'Page titles'],
  ['text-heading', 'Heading · आज का हिसाब', 'Section and panel headings'],
  ['text-body', 'Body · Gupta Bhojanalaya', 'Default text, list titles'],
  ['text-label', 'Label · बिक्री · आज, 12:00 pm', 'Secondary lines, form labels, chips'],
  ['text-caption', 'Caption · 2 बिल', 'Tab labels, tiny meta'],
];

function Block({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="border-b border-line pb-1 text-heading font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Swatch({ token }) {
  return (
    <div className="space-y-1">
      <div className="h-12 rounded-md border border-line" style={{ background: `var(--color-${token})` }} />
      <p className="text-caption font-semibold">{token}</p>
    </div>
  );
}

export default function DesignSystemPage() {
  const [segment, setSegment] = useState('all');
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <BrandMark size={48} />
        <PageHeader title="Design system" subtitle="Tokens: client/src/styles/index.css · Guide: docs/design-system.md" />
      </div>

      <Block title="Colour">
        {colorGroups.map((group) => (
          <div key={group.name} className="space-y-2">
            <p className="text-label font-semibold text-ink-muted">{group.name}</p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {group.tokens.map((token) => <Swatch key={token} token={token} />)}
            </div>
          </div>
        ))}
      </Block>

      <Block title="Typography">
        <ul className="space-y-3">
          {typeScale.map(([className, sample, use]) => (
            <li key={className}>
              <p className={`${className} font-bold`}>{sample}</p>
              <p className="text-caption text-ink-subtle">{className} · {use}</p>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Money">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <Amount paise={1715000} className="text-title" />
          <Amount paise={500000} sign="+" tone="success" />
          <Amount paise={4573000} tone="danger" />
          <Amount paise={4860000} tone="warning" />
        </div>
        <p className="text-label text-ink-muted">Green = money in · Red = to collect (लेना) · Orange = to pay (देना). Always tabular digits.</p>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button icon={Check}>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" icon={Trash2}>Danger</Button>
          <Button variant="voice" icon={Mic}>Voice</Button>
          <Button disabled>Disabled</Button>
        </div>
        <Button size="lg" fullWidth icon={Check}>Large, full width: the one main action</Button>
        <div className="flex gap-2">
          <IconButton icon={Phone} label="Call" className="text-brand-600" />
          <IconButton icon={Search} label="Search" />
        </div>
      </Block>

      <Block title="Inputs">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="ग्राहक का नाम" placeholder="जैसे: Gupta Bhojanalaya" hint="पूरा नाम लिखें" />
          <TextField label="मोबाइल नंबर" inputMode="numeric" defaultValue="98240" error="10 अंक का नंबर डालें" />
          <TextField label="खोजें" hideLabel leadingIcon={Search} type="search" placeholder="माल का नाम लिखें" />
          <SelectField
            label="माल (native select)"
            defaultValue="1"
            options={[
              { value: '1', label: 'Sarson Tel (Mustard Oil) — 80 लीटर बचे' },
              { value: '2', label: 'Atta (Wheat Flour) — 200 किलो बचे' },
            ]}
          />
        </div>
        <SegmentedControl
          label="Filter"
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'all', label: 'सब' },
            { value: 'sale', label: 'बिक्री' },
            { value: 'purchase', label: 'खरीद' },
          ]}
        />
      </Block>

      <Block title="Status">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="brand">बिक्री</Badge>
          <Badge tone="success" icon={Check}>पूरा भुगतान</Badge>
          <Badge tone="danger">खत्म</Badge>
          <Badge tone="warning" icon={TriangleAlert}>3 पीस</Badge>
        </div>
      </Block>

      <Block title="Surfaces">
        <Panel className="p-4">
          <p className="font-semibold">Panel</p>
          <p className="text-label text-ink-muted">Groups related figures. Border, no shadow.</p>
        </Panel>
        <List>
          <ListRow title="Static row" subtitle="Title wraps instead of truncating" trailing={<Amount paise={2260000} tone="danger" />} />
          <ListRow to="#" icon={<ArrowDownLeft className="text-success" aria-hidden />} title="Link row" subtitle="Whole row is the tap target" />
          <ListRow title="Row with action" subtitle="Separate 48px control" action={<IconButton icon={Phone} label="Call" />} />
        </List>
        <EmptyState icon={Package} message="Empty state: say what's missing in plain words." />
        <Button variant="secondary" icon={Users} onClick={() => setSheetOpen(true)}>Open sheet / dialog</Button>
        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Sheet"
          footer={<Button fullWidth onClick={() => setSheetOpen(false)}>ठीक है</Button>}
        >
          <p>Bottom sheet on phones, centred dialog from 768px. Esc, backdrop tap and the close button all dismiss it.</p>
        </Sheet>
      </Block>
    </div>
  );
}
