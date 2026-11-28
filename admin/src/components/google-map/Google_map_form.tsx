import React, { useState, useCallback, useEffect, useRef } from 'react'
import { GoogleMap, useJsApiLoader, Autocomplete, Marker } from '@react-google-maps/api'

import { CircularProgress, TextField } from '@mui/material'
import CurrentLocation from '../icons/current-location'
import { MapPin } from '../icons/map-pin'
import { GoogleMapLocation } from '@/types/types'
import { useUpdateCompanyMutation } from '@/peticiones/company'
import { useUpdateProjectMutation } from '@/peticiones/projects'

const libraries: any = ['places']
const LA_PAIZ_COORDS = { lat: -16.5, lng: -68.1193 }

export default function GoogleMapForm({
  onChange,
  onChangeCurrentLocation,
  data,
  disabled = false,
  icon = false,
  id,
  locations,
  company
}: {
  onChange?: (location: GoogleMapLocation) => void
  onChangeCurrentLocation?: (location: GoogleMapLocation) => void
  data?: GoogleMapLocation
  disabled?: boolean
  icon?: boolean
  id: string
  locations: any
  company: boolean
}) {
  // const [inputValue, setInputValue] = useState('')
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null)
  const [markerPosition, setMarkerPosition] = useState<google.maps.LatLng | null>(null)
  // const [address, setAddress] = useState<string | undefined>('')
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [location, setLocation] = useState<GoogleMapLocation | null>(null)


  const {
    mutate: updateCompany
    // isLoading: updating
  } = useUpdateCompanyMutation()

  const {
    mutate: updateProject
    // isLoading: updating
  } = useUpdateProjectMutation()


  const inputRef = useRef<HTMLInputElement>(null)

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google_map_autocomplete',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAP_API_KEY!,
    libraries
  })

  // const buildStreetAddress = (location: GoogleMapLocation) => {
  //   return location.street_address?.trim()
  // }

  const updateMarkerPosition = (latLng: google.maps.LatLng) => {
    setMarkerPosition(latLng)
    map?.setCenter(latLng)
  }

  const fillInputWithAddress = (formattedAddress: string) => {
    if (inputRef.current) {
      inputRef.current.value = formattedAddress
    }
  }

  const processPlaceComponents = (
    place: google.maps.GeocoderResult | google.maps.places.PlaceResult
  ): GoogleMapLocation => {
    const geometryLocation = place.geometry?.location
    const loc: GoogleMapLocation = {
      lat: geometryLocation?.lat() || 0,
      lng: geometryLocation?.lng() || 0,
      formattedAddress: place.formatted_address ?? '',
      street_address: '',
      city: '',
      state: '',
      zip: '',
      country: 'Bolivia'
    }

    place.address_components?.forEach((component: any) => {
      const [componentType] = component.types
      if (componentType === 'street_number') {
        loc.street_address += ` ${component.long_name}`
      } else if (componentType === 'route') {
        loc.street_address += ` ${component.long_name}`
      } else if (componentType === 'locality') {
        loc.city = component.long_name
      } else if (componentType === 'administrative_area_level_1') {
        loc.state = component.short_name
      } else if (componentType === 'postal_code') {
        loc.zip = component.long_name
      } else if (componentType === 'country') {
        loc.country = component.long_name
      }
    })

    loc.street_address = loc.street_address?.trim()
    return loc
  }

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        const latLng = e.latLng
        updateMarkerPosition(latLng)

        const geocoder = new google.maps.Geocoder()
        geocoder.geocode({ location: latLng }, (results, status) => {
          if (status === 'OK' && results?.[0]) {
            const place = results[0]
            const loc = processPlaceComponents(place)

            fillInputWithAddress(place.formatted_address ?? '')
            // setAddress(buildStreetAddress(loc))
            setLocation(loc) // Actualizamos el estado location
            onChange?.(loc)

          } else {
            console.error('Geocode falló por la razón:', status)
          }
        })
      }
    },
    [onChange, map]
  )

  const handlePlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace()
      if (place.geometry?.location) {
        const loc = processPlaceComponents(place)
        updateMarkerPosition(place.geometry.location)
        fillInputWithAddress(place.formatted_address ?? '')
        // setAddress(buildStreetAddress(loc))
        setLocation(loc)
        onChange?.(loc)

      }
    }
  }

  const handleCurrentLocationClick = () => {
    if (navigator?.geolocation) {
      navigator.geolocation.getCurrentPosition(
        position => {
          const { latitude, longitude } = position.coords
          const geocoder = new google.maps.Geocoder()
          const latlng = { lat: latitude, lng: longitude }

          geocoder.geocode({ location: latlng }, (results, status) => {
            if (status === 'OK' && results?.[0]) {
              const loc = processPlaceComponents(results[0])
              onChangeCurrentLocation?.(loc)
              updateMarkerPosition(new google.maps.LatLng(latitude, longitude))
              // setAddress(buildStreetAddress(loc))
              fillInputWithAddress(loc.formattedAddress ?? '')
              setLocation(loc) // Actualizamos el estado location
            } else {
              console.error('Geocode was not successful for the following reason:', status)
            }
          })
        },
        error => {
          console.error('Error getting current location:', error)
        }
      )
    } else {
      console.error('Geolocation is not supported by this browser.')
    }
  }

  useEffect(() => {
    if (map) {
      if (locations && locations.lat && locations.lng) {
        const latLng = new google.maps.LatLng(Number(locations.lat), Number(locations.lng))
        updateMarkerPosition(latLng)

        if (locations.address && inputRef.current) {
          inputRef.current.value = locations.address
          // setAddress(locations.address)
        }

        setLocation({
          lat: Number(locations.lat),
          lng: Number(locations.lng),
          formattedAddress: locations.address ?? '',
          street_address: '',
          city: '',
          state: '',
          zip: '',
          country: 'Bolivia'
        })
      } else if (data && data.lat && data.lng) {
        const latLng = new google.maps.LatLng(Number(data.lat), Number(data.lng))
        updateMarkerPosition(latLng)

        if (data.formattedAddress && inputRef.current) {
          inputRef.current.value = data.formattedAddress
          // setAddress(data.street_address || '')
        }

        setLocation({
          lat: data.lat,
          lng: data.lng,
          formattedAddress: data.formattedAddress ?? '',
          street_address: data.street_address ?? '',
          city: data.city ?? '',
          state: data.state ?? '',
          zip: data.zip ?? '',
          country: data.country ?? 'Bolivia'
        })
      }
    }
  }, [map, data, locations])

  useEffect(() => {
    if (map) {
      map.setCenter(LA_PAIZ_COORDS)
      if (markerPosition) {
        updateMarkerPosition(markerPosition)
      }
    }
  }, [map, markerPosition])

  useEffect(() => {
    if (location && id) {
      const payload = {
        id: id,
        location: {
          lat: location.lat,
          lng: location.lng,
          address: location.formattedAddress
        }
      }

      if (company) {
        updateCompany(payload, {
          onSuccess: () => {
            onChange?.(payload.location); 
          },
        })
      } else {
        updateProject(payload, {
          onSuccess: () => {
            onChange?.(payload.location); 
          },
        })
      }
    }
  }, [location, id, company, updateCompany, updateProject, onChange])

  if (loadError) {
    return <div>{'cargando'}</div>
  }

  return isLoaded ? (
    <div className='relative'>
      {/* <Typography
        variant='h6'
        fontWeight='bold'
        sx={{ alignSelf: 'start' }} // Alinea al inicio del contenedor
      >
        Dirección donde despachan sus envíos
      </Typography> */}
      <Autocomplete
        onLoad={setAutocomplete}
        onPlaceChanged={handlePlaceChanged}
        fields={['address_components', 'geometry', 'formatted_address']}
      >
        <TextField inputRef={inputRef} placeholder='Dirección' variant='outlined' fullWidth disabled={disabled} />
      </Autocomplete>
      {icon && (
        <div className='absolute top-4 left-0 flex h-12 w-10 items-center justify-center text-gray-400 '>
          <MapPin className='w-[18px]' />
        </div>
      )}
      <GoogleMap
        onLoad={mapInstance => setMap(mapInstance)}
        onClick={handleMapClick}
        center={LA_PAIZ_COORDS}
        zoom={14}
        mapContainerStyle={{ width: '100%', height: '450px', marginTop:5 }}
      >
        {markerPosition && <Marker position={markerPosition} />}
      </GoogleMap>
      {/* <Label className="my-2">{'Dirección donde despachan sus envíos'}</Label> */}
      <button
        type='button'
        onClick={handleCurrentLocationClick}
        className='absolute top-0 right-0 m-4 p-2 bg-blue-500 text-white rounded'
        disabled={disabled}
      >
        <CurrentLocation className='w-6 h-6' />
      </button>
      {/* <Label className="mb-2">{t('form:input-label-company-kind')}</Label>
      <input
        type="text"
        placeholder={""}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        className={`flex mt-4 h-12 w-full items-center rounded-md border border-gray-300 px-3 text-sm placeholder-gray-500 focus:outline-none disabled:cursor-not-allowed ${
          disabled ? 'bg-gray-200' : 'bg-white'
        }`}
        disabled={disabled}
      /> */}
    </div>
  ) : (
    <CircularProgress />
  )
}
