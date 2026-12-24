import "./globals.css";

export const metadata = {
  title: "JobFit AI | Resume analyzer",
  description:
    "Compare your resume with a job description and see what to improve.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
