import { Database } from 'lucide-react';

interface SupabaseSetupNoticeProps {
  title?: string;
}

export function SupabaseSetupNotice({
  title = 'Connect Your ELORA Supabase Backend',
}: SupabaseSetupNoticeProps) {
  return (
    <div className="border border-[#C5A46D]/50 bg-[#E8DCCB]/35 p-6 sm:p-8 text-[#1C1614] max-w-3xl mx-auto">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 shrink-0 flex items-center justify-center bg-[#4A101D] text-[#F8F4EC]">
          <Database className="w-5 h-5" />
        </div>
        <div className="space-y-3 text-sm">
          <h3 className="font-serif text-2xl font-medium text-[#1C1614]">{title}</h3>
          <p className="text-[#1C1614]/80 leading-relaxed">
            ÉLORA retrieves its 24 fragrances, user accounts, shopping bags, and orders directly from your external Supabase PostgreSQL project. To activate live database operations:
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-[#1C1614]/85">
            <li>
              Execute <code className="bg-[#F8F4EC] px-1.5 py-0.5 text-xs border border-[#1C1614]/15">database.sql</code> in your <strong>ELORA</strong> Supabase SQL Editor.
            </li>
            <li>
              Configure <code className="bg-[#F8F4EC] px-1.5 py-0.5 text-xs border border-[#1C1614]/15">VITE_SUPABASE_URL</code> and{' '}
              <code className="bg-[#F8F4EC] px-1.5 py-0.5 text-xs border border-[#1C1614]/15">VITE_SUPABASE_ANON_KEY</code> in your environment secrets (or <code className="bg-[#F8F4EC] px-1.5 py-0.5 text-xs border border-[#1C1614]/15">.env</code>).
            </li>
            <li>Reload the application to load your live catalog and authentication.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
