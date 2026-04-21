import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/hooks/useAuth";
import { ToastProvider } from "@/components/Toast";

export const metadata = {
  title: "My Business-Nepal",
  description: "B2B Marketplace connecting wholesalers, retailers, and delivery partners across Nepal.",
  icons: {
    icon: "/images/logoD.png",
    apple: "/images/logoD.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      </head>
      <body>
        <ToastProvider>
          <AuthProvider>
            <Header />
            <main>{children}</main>
            <Footer />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
