{
  description = "nomiss: an engineering lifecycle map kept in markdown, kept current by your AI agents";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "aarch64-darwin" "x86_64-darwin" "aarch64-linux" "x86_64-linux" ];
      forEach = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      packages = forEach (pkgs: {
        default = pkgs.rustPlatform.buildRustPackage {
          pname = "nomiss";
          version = (builtins.fromTOML (builtins.readFile ./Cargo.toml)).package.version;
          src = ./.;
          cargoLock.lockFile = ./Cargo.lock;
          doCheck = false;
          meta = {
            description = "An engineering lifecycle map kept in markdown, kept current by your AI agents";
            homepage = "https://github.com/seifelesllamseif/nomiss";
            license = pkgs.lib.licenses.mit;
            mainProgram = "nomiss";
          };
        };
      });
    };
}
