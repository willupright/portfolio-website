export default function Navbar() {
  return (
    <nav className="fixed top-0 w-full bg-white border-b z-50">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        <span className="text-gray-900 font-bold text-base sm:text-lg whitespace-nowrap">Will Upright</span>

        <div className="flex gap-3 sm:gap-6 text-xs sm:text-sm">
          <a href="/#hero" className="text-gray-600 hover:text-black">
            Home
          </a>
          <a href="/#projects" className="text-gray-600 hover:text-black">
            Projects
          </a>
          <a href="/#about" className="text-gray-600 hover:text-black">
            About
          </a>
          <a href="/#contact" className="text-gray-600 hover:text-black">
            Contact
          </a>
        </div>
      </div>
    </nav>
  );
}
