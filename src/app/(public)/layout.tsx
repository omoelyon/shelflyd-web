import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import SiteNotice from '@/components/layout/site-notice';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteNotice />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
