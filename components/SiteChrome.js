import Header from './Header';
import Footer from './Footer';
import HelpDock from './HelpDock';

// Every page but the homepage shares this shell.
export default function SiteChrome({ children }) {
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <HelpDock />
    </>
  );
}
