fn main() {
    let default = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |panic| {
        // `nomiss check | head`: head has enough and closed the pipe. End as quietly as other commands do.
        // 32 is a closed pipe on Linux and macOS, 109 and 232 on Windows.
        let text = panic.to_string();
        if text.contains("failed printing to stdout") && ["(os error 32)", "(os error 109)", "(os error 232)"].iter().any(|code| text.contains(code)) {
            std::process::exit(141);
        }
        default(panic);
    }));
    std::process::exit(nomiss::cli::run(std::env::args().skip(1).collect()));
}
