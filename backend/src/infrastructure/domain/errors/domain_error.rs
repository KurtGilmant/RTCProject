use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum DomainError {
    #[error("User not found")]
    UserNotFound,
    
    #[error("Server not found")]
    ServerNotFound,
    
    #[error("Channel not found")]
    ChannelNotFound,
    
    #[error("Message not found")]
    MessageNotFound,
    
    #[error("Invitation not found or expired")]
    InvitationNotFound,
    
    #[error("Member not found")]
    MemberNotFound,
    
    #[error("User is banned from this server until {0}")]
    UserBanned(String),
    
    #[error("User is permanently banned from this server")]
    UserBannedPermanently,
    
    #[error("Email already exists")]
    EmailAlreadyExists,
    
    #[error("Username already exists")]
    UsernameAlreadyExists,
    
    #[error("Invalid credentials")]
    InvalidCredentials,
    
    #[error("Unauthorized")]
    Unauthorized,
    
    #[error("Forbidden: {0}")]
    Forbidden(String),
    
    #[error("Already a member of this server")]
    AlreadyMember,
    
    #[error("Owner cannot leave the server")]
    OwnerCannotLeave,
    
    #[error("Validation error: {0}")]
    ValidationError(String),
    
    #[error("Internal error: {0}")]
    InternalError(String),
}

impl IntoResponse for DomainError {
    fn into_response(self) -> Response {
        let (status, code) = match &self {
            DomainError::UserNotFound 
            | DomainError::ServerNotFound 
            | DomainError::ChannelNotFound 
            | DomainError::MessageNotFound 
            | DomainError::InvitationNotFound
            | DomainError::MemberNotFound => (StatusCode::NOT_FOUND, "NOT_FOUND"),
            
            DomainError::EmailAlreadyExists 
            | DomainError::UsernameAlreadyExists 
            | DomainError::AlreadyMember => (StatusCode::CONFLICT, "CONFLICT"),
            
            DomainError::InvalidCredentials => (StatusCode::UNAUTHORIZED, "INVALID_CREDENTIALS"),
            DomainError::Unauthorized => (StatusCode::UNAUTHORIZED, "UNAUTHORIZED"),
            
            DomainError::Forbidden(_) 
            | DomainError::OwnerCannotLeave
            | DomainError::UserBanned(_)
            | DomainError::UserBannedPermanently => (StatusCode::FORBIDDEN, "FORBIDDEN"),
            
            DomainError::ValidationError(_) => (StatusCode::BAD_REQUEST, "VALIDATION_ERROR"),
            
            DomainError::InternalError(_) => (StatusCode::INTERNAL_SERVER_ERROR, "INTERNAL_ERROR"),
        };

        let body = Json(json!({
            "error": {
                "code": code,
                "message": self.to_string(),
            }
        }));

        (status, body).into_response()
    }
}
