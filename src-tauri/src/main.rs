// Impede que uma janela de console extra apareca no Windows em release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    live_caption_studio_lib::run()
}
