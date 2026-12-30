export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-disclaimer">
          <strong>Note:</strong> This application uses a 600-record fictional dataset
          provided for the FileSure technical assignment. It is{' '}
          <strong>not</strong> an official government or MCA database.
        </p>
        <p className="footer-meta">
          FileSure Company Search · Built with React, Vite, Fuse.js &amp; PapaParse
        </p>
      </div>
    </footer>
  )
}
