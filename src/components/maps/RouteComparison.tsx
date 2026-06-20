"use client";

import React, { useState, useCallback, useRef, useEffect, useId } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "@googlemaps/js-api-loader";
import { MapPin, Car, Train, ArrowRight, Leaf, AlertCircle } from "lucide-react";
import { routeComparisonSchema, type RouteComparisonSchema } from "@/lib/validations/carbonSchema";
import emissionFactors from "@/data/emissionFactors.json";
import type { RouteComparisonResult } from "@/types";

// ============================================================
// Shared Google Maps Loader (singleton)
// ============================================================
// @googlemaps/js-api-loader injects a single <script> tag keyed by `id`.
// Once loaded, calling `new Loader()` again with different options
// (e.g. a different `libraries` array) throws at runtime. To avoid this,
// every part of this file shares ONE Loader instance with a superset of
// the libraries needed by any caller (places + routes covers both the
// map/directions rendering and the distance matrix lookup).
let sharedLoader: Loader | null = null;

function getSharedMapsLoader(apiKey: string): Loader {
  if (!sharedLoader) {
    sharedLoader = new Loader({
      apiKey,
      version: "weekly",
      libraries: ["places", "routes"],
    });
  }
  return sharedLoader;
}

// ============================================================
// Helpers
// ============================================================

interface TransportOption {
  key: string;
  label: string;
  factor: number;
}

const PRIVATE_MODES: TransportOption[] = Object.entries(
  emissionFactors.transportation.modes
)
  .filter(([key]) =>
    ["car_petrol", "car_diesel", "car_cng", "car_ev", "two_wheeler_petrol", "two_wheeler_ev"].includes(key)
  )
  .map(([key, val]) => ({ key, label: val.label, factor: val.factor }));

const PUBLIC_MODES: TransportOption[] = Object.entries(
  emissionFactors.transportation.modes
)
  .filter(([key]) =>
    ["metro_rail", "city_bus", "suburban_train", "intercity_train"].includes(key)
  )
  .map(([key, val]) => ({ key, label: val.label, factor: val.factor }));

function calculateRouteCarbonKg(distanceKm: number, factor: number): number {
  return distanceKm * factor;
}

// ============================================================
// Map display component
// ============================================================

interface MapDisplayProps {
  origin: string;
  destination: string;
  apiKey: string;
}

function MapDisplay({ origin, destination, apiKey }: MapDisplayProps): React.JSX.Element {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!mapRef.current || !origin || !destination) return;

    const loader = getSharedMapsLoader(apiKey);

    loader.load().then(async (google) => {
      if (!mapRef.current) return;

      const map = new google.maps.Map(mapRef.current, {
        zoom: 12,
        center: { lat: 20.5937, lng: 78.9629 }, // India center
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      });

      const directionsService = new google.maps.DirectionsService();
      const directionsRenderer = new google.maps.DirectionsRenderer({
        map,
        suppressMarkers: false,
        polylineOptions: {
          strokeColor: "#10b981",
          strokeWeight: 4,
        },
      });

      try {
        const result = await new Promise<google.maps.DirectionsResult>(
          (resolve, reject) => {
            directionsService.route(
              {
                origin,
                destination,
                travelMode: google.maps.TravelMode.DRIVING,
                region: "IN",
              },
              (response, status) => {
                if (status === google.maps.DirectionsStatus.OK && response) {
                  resolve(response);
                } else {
                  reject(new Error(`Directions request failed: ${status}`));
                }
              }
            );
          }
        );
        directionsRenderer.setDirections(result);
        setMapLoaded(true);
      } catch {
        setMapError("Could not calculate route. Please check the addresses.");
      }
    }).catch(() => {
      setMapError("Failed to load Google Maps. Please check your API key.");
    });
  }, [origin, destination, apiKey]);

  if (mapError) {
    return (
      <div
        className="flex items-center gap-2 p-4 rounded-xl bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 text-sm"
        role="alert"
      >
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        {mapError}
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={mapRef}
        className="w-full rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        style={{ height: "320px", minHeight: "280px" }}
        aria-label={`Map showing route from ${origin} to ${destination}`}
        role="img"
      />
      {!mapLoaded && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-xl"
          aria-live="polite"
          role="status"
        >
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-gray-500">Loading map...</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Comparison result display
// ============================================================

interface ComparisonResultPanelProps {
  comparison: RouteComparisonResult;
  privateLabel: string;
  publicLabel: string;
}

function ComparisonResultPanel({
  comparison,
  privateLabel,
  publicLabel,
}: ComparisonResultPanelProps): React.JSX.Element {
  return (
    <div
      className="eco-card p-6"
      role="region"
      aria-label="Route carbon comparison results"
      aria-live="polite"
    >
      <h3 className="font-bold text-gray-900 dark:text-gray-50 mb-4 flex items-center gap-2">
        <Leaf className="w-5 h-5 text-emerald-500" aria-hidden="true" />
        Carbon Comparison
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {/* Private transport */}
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2 mb-2">
            <Car className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span className="text-sm font-semibold text-red-800 dark:text-red-200">
              {privateLabel}
            </span>
          </div>
          <div className="text-2xl font-extrabold text-red-700 dark:text-red-300">
            {comparison.privateCarbonKg.toFixed(3)} kg
          </div>
          <div className="text-xs text-red-500 dark:text-red-400 mt-0.5">
            CO₂e per trip
          </div>
        </div>

        {/* Public transport */}
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-2 mb-2">
            <Train className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
              {publicLabel}
            </span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {comparison.publicCarbonKg.toFixed(3)} kg
          </div>
          <div className="text-xs text-emerald-500 dark:text-emerald-400 mt-0.5">
            CO₂e per trip
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {comparison.savingKg.toFixed(3)} kg CO₂e
          </span>{" "}
          saved per trip by choosing public transport —{" "}
          <span className="font-semibold">
            {comparison.savingPercent.toFixed(0)}% lower emissions
          </span>
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          Distance: {comparison.distanceKm.toFixed(1)} km. Over 250 working days
          per year, switching saves{" "}
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            ~{((comparison.savingKg * 250 * 2) / 1000).toFixed(2)} tonnes CO₂e/yr
          </span>{" "}
          (round trip).
        </p>
      </div>
    </div>
  );
}

// ============================================================
// Main RouteComparison component
// ============================================================

export default function RouteComparison(): React.JSX.Element {
  const [comparisonResult, setComparisonResult] = useState<RouteComparisonResult | null>(null);
  const [submittedData, setSubmittedData] = useState<RouteComparisonSchema | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [distanceError, setDistanceError] = useState<string | null>(null);

  const originId = useId();
  const destId = useId();
  const privateModeId = useId();
  const publicModeId = useId();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RouteComparisonSchema>({
    resolver: zodResolver(routeComparisonSchema),
    defaultValues: {
      origin: "",
      destination: "",
      privateMode: "car_petrol",
      publicMode: "metro_rail",
    },
  });

  const apiKey = process.env["NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"] ?? "";

  const onSubmit: SubmitHandler<RouteComparisonSchema> = useCallback(
    async (data) => {
      setCalculating(true);
      setDistanceError(null);

      try {
        // Use Google Maps Distance Matrix to get real distance
        const loader = getSharedMapsLoader(apiKey);

        const google = await loader.load();
        const service = new google.maps.DistanceMatrixService();

        const matrixResult = await new Promise<google.maps.DistanceMatrixResponse>(
          (resolve, reject) => {
            service.getDistanceMatrix(
              {
                origins: [data.origin],
                destinations: [data.destination],
                travelMode: google.maps.TravelMode.DRIVING,
                region: "IN",
              },
              (response, status) => {
                if (status === google.maps.DistanceMatrixStatus.OK && response) {
                  resolve(response);
                } else {
                  reject(new Error(`Distance matrix request failed: ${status}`));
                }
              }
            );
          }
        );

        const element = matrixResult.rows[0]?.elements[0];
        if (!element || element.status !== "OK") {
          setDistanceError(
            "Could not calculate distance between these locations. Please check the addresses."
          );
          setCalculating(false);
          return;
        }

        const distanceKm = (element.distance?.value ?? 0) / 1000;

        const privateFactor =
          emissionFactors.transportation.modes[data.privateMode as keyof typeof emissionFactors.transportation.modes]?.factor ?? 0.171;
        const publicFactor =
          emissionFactors.transportation.modes[data.publicMode as keyof typeof emissionFactors.transportation.modes]?.factor ?? 0.011;

        const privateCarbonKg = calculateRouteCarbonKg(distanceKm, privateFactor);
        const publicCarbonKg = calculateRouteCarbonKg(distanceKm, publicFactor);
        const savingKg = privateCarbonKg - publicCarbonKg;
        const savingPercent = privateCarbonKg > 0 ? (savingKg / privateCarbonKg) * 100 : 0;

        setComparisonResult({
          distanceKm,
          privateCarbonKg,
          publicCarbonKg,
          savingKg,
          savingPercent,
        });

        setSubmittedData(data);
      } catch {
        setDistanceError(
          "Failed to calculate route. Please check your inputs and try again."
        );
      } finally {
        setCalculating(false);
      }
    },
    [apiKey]
  );

  const watchedPrivateMode = watch("privateMode");
  const watchedPublicMode = watch("publicMode");

  const privateLabel =
    PRIVATE_MODES.find((m) => m.key === watchedPrivateMode)?.label ?? watchedPrivateMode;
  const publicLabel =
    PUBLIC_MODES.find((m) => m.key === watchedPublicMode)?.label ?? watchedPublicMode;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-label="Route carbon comparison form"
        className="eco-card p-6 space-y-4"
      >
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">
          Compare Route Carbon Cost
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Enter origin and destination to compare the carbon footprint of
          driving vs taking public transport.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={originId} className="eco-label">
              Origin
            </label>
            <div className="relative">
              <MapPin
                className="absolute left-3 top-3.5 w-4 h-4 text-gray-400"
                aria-hidden="true"
              />
              <input
                id={originId}
                type="text"
                placeholder="e.g. Andheri Station, Mumbai"
                aria-invalid={!!errors.origin}
                aria-describedby={errors.origin ? `${originId}-err` : undefined}
                className="eco-input pl-10"
                {...register("origin")}
              />
            </div>
            {errors.origin && (
              <p id={`${originId}-err`} className="eco-error" role="alert">
                {errors.origin.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={destId} className="eco-label">
              Destination
            </label>
            <div className="relative">
              <MapPin
                className="absolute left-3 top-3.5 w-4 h-4 text-gray-400"
                aria-hidden="true"
              />
              <input
                id={destId}
                type="text"
                placeholder="e.g. BKC, Mumbai"
                aria-invalid={!!errors.destination}
                aria-describedby={errors.destination ? `${destId}-err` : undefined}
                className="eco-input pl-10"
                {...register("destination")}
              />
            </div>
            {errors.destination && (
              <p id={`${destId}-err`} className="eco-error" role="alert">
                {errors.destination.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={privateModeId} className="eco-label">
              <Car className="inline w-3.5 h-3.5 mr-1 text-red-500" aria-hidden="true" />
              Private Transport
            </label>
            <select
              id={privateModeId}
              className="eco-input"
              aria-describedby={errors.privateMode ? `${privateModeId}-err` : undefined}
              {...register("privateMode")}
            >
              {PRIVATE_MODES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={publicModeId} className="eco-label">
              <Train className="inline w-3.5 h-3.5 mr-1 text-emerald-500" aria-hidden="true" />
              Public Transport
            </label>
            <select
              id={publicModeId}
              className="eco-input"
              aria-describedby={errors.publicMode ? `${publicModeId}-err` : undefined}
              {...register("publicMode")}
            >
              {PUBLIC_MODES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {distanceError && (
          <div
            className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 text-sm"
            role="alert"
            aria-live="assertive"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            {distanceError}
          </div>
        )}

        <button
          type="submit"
          disabled={calculating}
          className="btn-primary w-full sm:w-auto"
          aria-label="Compare carbon emissions for the route"
        >
          {calculating ? (
            <>
              <span
                className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              />
              Calculating...
            </>
          ) : (
            <>
              Compare Carbon Cost
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {comparisonResult && submittedData && (
        <>
          <MapDisplay
            origin={submittedData.origin}
            destination={submittedData.destination}
            apiKey={apiKey}
          />
          <ComparisonResultPanel
            comparison={comparisonResult}
            privateLabel={privateLabel}
            publicLabel={publicLabel}
          />
        </>
      )}
    </div>
  );
}