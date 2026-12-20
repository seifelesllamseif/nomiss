fn main() {
    std::process::exit(nomiss::cli::run(std::env::args().skip(1).collect()));
}
