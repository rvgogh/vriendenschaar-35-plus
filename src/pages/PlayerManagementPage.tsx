import { Navigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { PageHeader } from '@/components/PageHeader';
import { PageLoading } from '@/components/PageLoading';
import PlayerManagement from '@/components/PlayerManagement';

const PlayerManagementPage = () => {
  const { role, loading } = useUserRole();

  if (loading) {
    return <PageLoading message="Laden..." />;
  }

  if (role !== 'superuser') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
      <div className="container mx-auto px-4 py-8">
        <PageHeader
          title="Spelerbeheer"
          subtitle="Accounts koppelen, teamindeling instellen en spelers archiveren"
          showBackButton={false}
        />
        <PlayerManagement />
      </div>
    </div>
  );
};

export default PlayerManagementPage;
