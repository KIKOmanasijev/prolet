#!/bin/sh
# Surfaces and furniture of the 3D view, all CC0 from Poly Haven. Expects the 1k downloads in .art/dl.
set -e
cd "$(dirname "$0")/.."; D=.art/dl; O=src/art3d
for n in leafy_grass sandy_gravel pavement_03 concrete_tiles_02 asphalt_02 large_floor_tiles_02 wood_floor concrete_pavers_02 rubber_tiles concrete_wall_008 painted_plaster_wall clay_roof_tiles_02 bark_brown_02 wood_planks grey_roof_01 stone_wall_04; do
  cwebp -quiet -q 78 -resize 512 512 $D/tex/$n-diff.jpg -o $O/t/$n.webp & cwebp -quiet -q 76 -resize 512 512 $D/tex/$n-nor.jpg -o $O/t/$n-n.webp & wait
done
cwebp -quiet -q 82 -resize 2048 1024 $D/sky.jpg -o $O/sky.webp
for m in painted_wooden_chair_01 painted_wooden_bench potted_plant_01 potted_plant_02 street_lamp_01 metal_stool_01 hanging_industrial_lamp; do
  npx -y @gltf-transform/cli optimize $D/models/$m/$m.gltf $O/m/$m.glb --compress meshopt --texture-compress webp --texture-size 512 >/dev/null 2>&1 &
done; wait
# the heavy ones with far fewer triangles
for m in "potted_plant_02 0.08 0.02" "potted_plant_01 0.05 0.03" "street_lamp_01 0.06 0.01" "metal_stool_01 0.25 0.005" "hanging_industrial_lamp 0.15 0.01"; do set -- $m
  npx -y @gltf-transform/cli optimize $D/models/$1/$1.gltf $O/m/$1.glb --compress meshopt --texture-compress webp --texture-size 512 --simplify-ratio $2 --simplify-error $3 >/dev/null 2>&1 &
done; wait
