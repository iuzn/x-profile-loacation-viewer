import Layout from '@/components/layout/Layout';
import Main from '@/components/views/Main';
import RootLayout from '@/components/layout/RootLayout';

// This file is no longer used - injected UI has been removed
// Kept for reference only
export default function App() {
  return (
    <RootLayout>
      <Layout>
        <Main />
      </Layout>
    </RootLayout>
  );
}
