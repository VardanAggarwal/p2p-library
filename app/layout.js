import './globals.css';

export const metadata = {
  title: 'Shelf Circulation',
  description: 'Put the books on your shelf back into circulation.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
