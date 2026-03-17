use std::sync::Arc;
use socketioxide::SocketIo;
use sqlx::PgPool;

use crate::application::services::{AuthService, ServerService, ChannelService, MessageService};
use crate::config::Settings;
use crate::domain::repositories::{UserRepository, ServerRepository, ChannelRepository, MessageRepository};
use crate::infrastructure::persistence::postgres::{
    PgUserRepository, PgServerRepository, PgChannelRepository, PgMessageRepository,
};

#[derive(Clone)]
pub struct AppState {
    pub settings: Settings,
    pub user_repo: Arc<dyn UserRepository>,
    pub server_repo: Arc<dyn ServerRepository>,
    pub channel_repo: Arc<dyn ChannelRepository>,
    pub message_repo: Arc<dyn MessageRepository>,
    pub auth_service: Arc<AuthService>,
    pub server_service: Arc<ServerService>,
    pub channel_service: Arc<ChannelService>,
    pub message_service: Arc<MessageService>,
    pub socket_io: Option<SocketIo>,
    pub redis_client: redis::Client,
}

impl AppState {
    pub fn new(db_pool: PgPool, redis_client: redis::Client, settings: Settings) -> Self {
        let user_repo: Arc<dyn UserRepository> = Arc::new(PgUserRepository::new(db_pool.clone()));
        let server_repo: Arc<dyn ServerRepository> = Arc::new(PgServerRepository::new(db_pool.clone()));
        let channel_repo: Arc<dyn ChannelRepository> = Arc::new(PgChannelRepository::new(db_pool.clone()));
        let message_repo: Arc<dyn MessageRepository> = Arc::new(PgMessageRepository::new(db_pool.clone()));

        let auth_service = Arc::new(AuthService::new(user_repo.clone(), settings.clone()));
        let server_service = Arc::new(ServerService::new(server_repo.clone(), channel_repo.clone()));
        let channel_service = Arc::new(ChannelService::new(server_repo.clone(), channel_repo.clone()));
        let message_service = Arc::new(MessageService::new(
            server_repo.clone(),
            channel_repo.clone(),
            message_repo.clone(),
            user_repo.clone(),
        ));

        Self {
            settings,
            user_repo,
            server_repo,
            channel_repo,
            message_repo,
            auth_service,
            server_service,
            channel_service,
            message_service,
            socket_io: None,
            redis_client,
        }
    }

    pub fn with_socket_io(mut self, io: SocketIo) -> Self {
        self.socket_io = Some(io);
        self
    }
}

#[cfg(test)]
impl AppState {
    pub fn new_for_test(
        user_repo: Arc<dyn UserRepository>,
        server_repo: Arc<dyn ServerRepository>,
        channel_repo: Arc<dyn ChannelRepository>,
        message_repo: Arc<dyn MessageRepository>,
        settings: Settings,
    ) -> Self {
        let auth_service = Arc::new(AuthService::new(user_repo.clone(), settings.clone()));
        let server_service = Arc::new(ServerService::new(server_repo.clone(), channel_repo.clone()));
        let channel_service = Arc::new(ChannelService::new(server_repo.clone(), channel_repo.clone()));
        let message_service = Arc::new(MessageService::new(
            server_repo.clone(),
            channel_repo.clone(),
            message_repo.clone(),
            user_repo.clone(),
        ));

        Self {
            settings,
            user_repo,
            server_repo,
            channel_repo,
            message_repo,
            auth_service,
            server_service,
            channel_service,
            message_service,
            socket_io: None,
            // Client Redis factice — uniquement pour les tests
            redis_client: redis::Client::open("redis://127.0.0.1/").unwrap(),
        }
    }
}