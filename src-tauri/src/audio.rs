//! Captura de audio do sistema (loopback).
//!
//! STUB para a v1. Estes comandos existem para que o `AudioCaptureService`
//! do frontend possa consultar capacidade nativa de loopback. A implementacao
//! real (WASAPI via `cpal`) entra na v2.

use serde::Serialize;

#[derive(Serialize)]
pub struct SystemAudioDevice {
    pub id: String,
    pub name: String,
    pub is_loopback: bool,
}

/// Retorna se a captura nativa de audio do sistema esta disponivel nesta build.
/// Na v1 sempre `false` (apenas microfone/entrada via Web Audio API no frontend).
#[tauri::command]
pub fn system_audio_supported() -> bool {
    false
}

/// Lista dispositivos de loopback do sistema. Vazio na v1 (stub).
#[tauri::command]
pub fn system_audio_devices() -> Vec<SystemAudioDevice> {
    Vec::new()
}
