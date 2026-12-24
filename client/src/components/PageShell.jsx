const PageShell = ({ children, className = '', size = 'default' }) => {
  const widths = {
    default: 'max-w-6xl',
    wide: 'max-w-[1240px]',
    narrow: 'max-w-2xl'
  };

  return (
    <main className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${widths[size]} ${className}`}>
      {children}
    </main>
  );
};

export default PageShell;
