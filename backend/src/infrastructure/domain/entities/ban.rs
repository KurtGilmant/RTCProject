use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Ban {
    pub id: Uuid,
    pub user_id: Uuid,
    pub server_id: Uuid,
    pub banned_by: Uuid,
    pub banned_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}

impl Ban {
    pub fn new(user_id: Uuid, server_id: Uuid, banned_by: Uuid, expires_at: DateTime<Utc>) -> Self {
        Self {
            id: Uuid::new_v4(),
            user_id,
            server_id,
            banned_by,
            banned_at: Utc::now(),
            expires_at,
        }
    }

    pub fn is_active(&self) -> bool {
        Utc::now() < self.expires_at
    }

    pub fn is_permanent(&self) -> bool {
        // Consider bans > 100 years as permanent
        let duration = self.expires_at - self.banned_at;
        duration.num_days() > 36500 // ~100 years
    }
}
