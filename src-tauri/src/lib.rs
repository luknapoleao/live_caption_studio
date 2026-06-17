//! Nucleo nativo do Live Caption Studio.
//!
//! Na v1 mantemos a logica de negocio no TypeScript (frontend). O Rust expoe
//! apenas os pontos que precisam de acesso nativo ao sistema operacional.
//!
//! O comando `system_audio_devices` e um STUB intencional: a captura de audio
//! do sistema (loopback WASAPI no Windows) sera implementada na v2 usando uma
//! crate como `cpal`. A assinatura ja existe para que o frontend possa evoluir
//! sem reescrita.

mod audio;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            audio::system_audio_devices,
            audio::system_audio_supported
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Live Caption Studio");
}
