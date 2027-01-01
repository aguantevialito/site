-- Soporte para varios mapas de la hinchada. Los datos existentes quedan en el mapa "estadio".

-- StadiumZone: numero unico por mapa
ALTER TABLE "StadiumZone" ADD COLUMN "map" TEXT NOT NULL DEFAULT 'estadio';
DROP INDEX "StadiumZone_number_key";
CREATE UNIQUE INDEX "StadiumZone_map_number_key" ON "StadiumZone"("map", "number");

-- ZoneVote: una zona activa por hincha y por mapa
ALTER TABLE "ZoneVote" ADD COLUMN "map" TEXT NOT NULL DEFAULT 'estadio';
DROP INDEX "ZoneVote_voterKey_key";
CREATE UNIQUE INDEX "ZoneVote_map_voterKey_key" ON "ZoneVote"("map", "voterKey");
